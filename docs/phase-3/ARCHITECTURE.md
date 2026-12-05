# Supermarket Orders and Distributor Earnings (Phase 3) — Architecture

**Status:** Draft v7, 5 December 2026. Designed, not built. v2 applied the first five-reviewer review of PR #26 and the owner's answers of 4 December; v3 the second review and the answers of 5 December; v4 the third review and the owner's two further answers that day; v5 the fourth review and three more answers; v6 the fifth review; v7 the sixth (§15).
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
| `supabase/migrations` | One migration for the new tables, grants, views and functions below, with pgTAP tests. Needs Phase 1's migrations and Phase 2's `outlets`. It also **replaces these existing objects** (each stays compatible with the apps already live, §13.1): `private.check_credits` (searches `sm_payments` too, §6.4), `private.replace_older_emails` and `private.job_still_true` (payout email families, §11), `notification_jobs` (new nullable `payout_id` and `about` columns, new template values), `public.update_profile` (a phone change needs a fresh sign-in and queues an email, §6.5), `private.decide_distributor` (sets the trusted phone on approval, §6.5), `private.stamp_email` (sets `about`) and `public.resend_notification` (copies `payout_id` and `about`), `public.delete_draft_outlet` (refuses an outlet that is a branch), and Phase 2's `public.close_distributor(id, expected_version, customer_message, internal_note, hide_linked_outlets, shown_outlet_ids)`, dropped and recreated with one more defaulted argument, `shown_forfeit_kobo bigint default null`, as Phase 2 did when it added `shown_outlet_ids`; a call with the six old arguments still works (also forfeits unpaid shares, §6.3). `distributors` gains the nullable `trusted_phone`, `trusted_phone_set_at` and `trusted_phone_reason`, and the `distributor_events.type` check gains `phone_changed`, `phone_trusted`, `shares_forfeited`, `shares_restored`, `payout_exception_reviewed` and `recovery_recorded`. Each replaced function starts from its latest definition in the live migration set (for example `resend_notification` from `20261203000600`, `job_still_true` and `stamp_email` from `20261203000100`, `close_distributor` from `20261204000100`). `admin_queue_counts` is **not** changed: the live admin parses its queue names strictly, so the supermarket queues are a new view, `admin_sm_queue_counts` (§11) |
| `supabase/functions/invoice-pdf` | Takes `kind` (`distributor` or `supermarket`) with the invoice id; **a request without `kind` is a distributor invoice**, so the live Phase 1 trigger keeps working while the two deploy separately. The supermarket kind reads `public.sm_invoice_for_pdf`, finishes with `public.finish_sm_invoice_pdf` (PostgREST exposes only `public`), and has its own snapshot schema and text: account, branch, delivered quantities, the version number and issue date, "Received when issued", "Amount due" and "This invoice may have been replaced. Ask Charis before paying." It prints no lead time, no dealer reference and no delivery charge; the transfer narration is the account reference and the invoice number. Stored at `invoices/sm/{invoice_id}.pdf` |
| `supabase/functions/send-notifications` | No change: emails are built in SQL (subject and text in the job's payload), so the five new emails (§11) need only database code |
| `apps/admin` | New `src/supermarkets/` (routes in §7). Settings › Prices gains the supermarket price column. The distributor page gains a Supermarkets tab. The home page gains three figures |
| `apps/portal` | New `src/supermarkets/` (My supermarkets, Payouts). Profile gains the payout account card |
| `packages/shared` | `lib/money.ts` gains `shareOf(lines, part)` for on-screen previews only; `lib/rpc.ts` gains typed wrappers; status labels for the new badges |
| `charis-website` | No change |

## 3. Principles carried over

The platform rules hold unchanged (ARCHITECTURE §1). The ones that matter most here:

- **The database works out every amount.** Screens show previews; invoice totals, margins, shares and balances are computed in Postgres from copied prices and recorded quantities. No function accepts a total, a margin or a share from the browser. The one exception is a payout's lines: they record what staff actually sent from the bank (§6.5), and the database checks them against the distributor's orders and keeps any difference owed.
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
| `sm_orders` | `id`, `order_number` and `invoice_number` (from Phase 1's `private.order_number_seq` and `private.invoice_number_seq`; **Decision:** one invoice number series, and sharing the order series too is a technical choice so no number is used twice), `account_id`, `outlet_id`, `idempotency_key` (unique), `request_hash`, `distributor_id` (copied from the branch when that distributor is approved, otherwise null), `forfeited_closed_at` and `forfeited_close_event` (set by a close, §6.3), `forfeited_unlinked_at` and `forfeited_unlink_event` (set by a branch unlink), `written_off_at`, `written_off_kobo` (the debt written off), `write_off_reason` — three separate causes, each set and cleared only by its own functions; an order's share is **forfeited** while any of them is set, `delivery_charge_kobo`, `distributor_part_kobo` (§6.2), `account_snapshot`, `branch_snapshot`, `seller_snapshot`, `status` (`invoiced` / `scheduled` / `delivered` / `cancelled`), `delivery_date`, `delivered_on`, `received_by`, `entered_by`, `version`, timestamps |
| `sm_order_lines` (`keep_fixed`, except `qty_ordered`, `qty_delivered`, `qty_returned`, `removed` and the two price columns, which only the change, delivery, return and re-price functions write) | `order_id`, `line_no`, `variant_id`, `product_name`, `variant_label`, `ordering_unit`, `units_per_ordering_unit` (copied), `sm_unit_price_kobo`, `dist_unit_price_kobo` (copied; null when the variant has no distributor price, which counts as no margin; re-pricing copies both again, §6.1), `qty_ordered`, `qty_delivered` (null until delivered), `qty_returned` (default 0), `removed` (a line taken off before delivery) |
| `sm_invoices` | `id`, `order_id`, `version_no` (unique together), `issued_at`, `issued_by`, `reason` (staff only), `distributor_reason` (shown to the distributor when this version lowers their share), `lines jsonb` (each line's billed quantity, supermarket price, distributor price and total, so a re-price never loses the prices an earlier share was worked out from), `total_kobo`, `margin_kobo`, `bank_snapshot`, `received_at_issue_kobo`, `pdf_status`, `pdf_sha256`, `pdf_ready_at`, `superseded_at` |
| `sm_delivery_dates` | every date set: `order_id`, `delivery_date`, `reason`, `set_by`, `set_at`, `voided_at`, `voided_by` |
| `sm_returns` | `order_id`, `line_no`, `qty`, `reason`, `distributor_reason`, `by`, `at`, `voided_at`, `voided_by`, `void_reason` |
| `sm_payments` | `order_id`, `method` (`transfer` / `cash` / `cheque`), `received_on`, `amount_kobo` (above zero), `bank_txn_ref` (null for a manual credit), `ref_key`, `bank_amount_kobo` (at least `amount_kobo`), `manual_payer`, `manual_statement_line`, `manual_reason` (a transfer with no reference, as ARCHITECTURE §7.4), `shared_with uuid[]` (other order ids, distributor or supermarket), `shared_reason`, `similar_to uuid[]`, `similar_reason`, `bank_checked` (true for a transfer or a cheque: "arrived" or "cleared"), `note`, `by`, `at`, `corrects`, `voided_at`, `voided_by`, `void_reason` |
| `sm_refunds` | `order_id`, `amount_kobo`, `refunded_on`, `note`, `by`, `at`, `voided_at`, `voided_by`, `void_reason` |
| `sm_credit_moves` | an account's credit applied from one order to another of the same account: `from_order_id`, `to_order_id`, `amount_kobo` (above zero), `reason`, `by`, `at`, `voided_at`, `voided_by`, `void_reason` |

**Append-only.** `sm_events`, `payout_account_history` and `sm_invoices` (except `superseded_at` and the PDF columns) take the Phase 1 `keep_fixed` trigger. `sm_orders` takes it too, allowing only `status`, `delivery_date`, `delivered_on`, `received_by`, the charge and part, `distributor_id`, the forfeit and write-off columns, `version` and `updated_at`; its snapshots never change. The voidable tables allow only these, through their functions: `sm_payments`, `sm_refunds`, `sm_returns`, `sm_credit_moves`, `sm_delivery_dates` — the `voided_*` columns, once; `distributor_payouts` — the `voided_*` and `exception_review*` columns, once each, and `version`; `distributor_recoveries` — the `voided_*` columns, once, and `version`; `distributor_payouts.reference`, `paid_on` and `method` change only through `correct_payout_details`, which keeps the original in an event.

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
| `payout_account_history` | append-only copy of every save: `distributor_id`, `version` (the account's version after that save), the three fields, `changed_at`, `session_id` |
| `distributor_payouts` | `id`, `distributor_id`, `idempotency_key` (unique), `request_hash`, `paid_on`, `method`, `reference`, `account_snapshot` (bank, name, number, account `version`), `phone_number_called` (the number staff say they called, stored as given), `trusted_phone_at_record` (the trusted number when recorded, possibly empty), `account_changed_after_call` (true when the account paid was not the current one when recorded), `phone_confirmed` (true unless the payout is an exception), `total_kobo` (above zero), `exception_reason` (set when recorded although the distributor was no longer approved, had no trusted number, or the number called was not the trusted one, §6.5), `exception_reviewed_at`, `exception_reviewed_by`, `exception_review_note`, `version`, `recorded_by`, `recorded_at`, `voided_at`, `voided_by`, `void_reason` |
| `payout_checks` | `id`, `week_start`, `matched`, `unmatched_note`, `done_by`, `done_at`; one row per weekly check |
| `distributor_recoveries` | money a distributor paid back to Charis: `distributor_id`, `amount_kobo` (above zero, the sum of its lines), `received_on`, `method`, `reference`, `reason`, `version`, `by`, `at`, `voided_at`, `voided_by`, `void_reason` |
| `recovery_lines` | `recovery_id`, `order_id`, `amount_kobo` (above zero, at most what that order owes Charis when recorded) — a recovery settles named orders, so the same money is never taken twice |
| `payout_lines` | `payout_id`, `order_id`, `amount_kobo` (may be negative: an adjustment), unique on (`payout_id`, `order_id`) |

## 5. Money rules

Each rule is one SQL function in `private`, used by every view and function, so the screens, the PDF and the tests all read the same figures.

| Function | Rule |
|---|---|
| `sm_invoice_total(order)` | 0 for a cancelled order; otherwise Σ billed quantity × `sm_unit_price_kobo` (current invoice) |
| `sm_margin(order)` | Σ billed quantity × max(0, `sm_unit_price_kobo` − coalesce(`dist_unit_price_kobo`, `sm_unit_price_kobo`)) — a null distributor price gives no margin |
| `sm_share(order)` | 0 without a distributor or when cancelled; otherwise max(0, margin − `distributor_part_kobo`) (**Decision**, 5 Dec 2026: never negative). A change, re-price, short delivery or return that drops the margin below the part floors the share at 0; the part is not changed |
| `sm_received(order)` | Σ payments not voided + Σ credit moved in − Σ credit moved out − Σ refunds (moves and refunds not voided) |
| `sm_balance(order)` | received + `written_off_kobo` (when written off) − invoice total: below zero the supermarket owes; above zero the account holds that much **credit** (§6.4) |
| `sm_payment_status(order)` | checked in this order: `cancelled`; `written_off`; `overpaid` (balance above 0); `paid` (balance 0, including a ₦0 invoice with nothing received); `unpaid` (nothing received); `part_paid` |
| `sm_paid_out(order)` | Σ `payout_lines` of payouts not voided − Σ `recovery_lines` of recoveries not voided |
| `sm_forfeited(order)` | any of `forfeited_closed_at`, `forfeited_unlinked_at`, `written_off_at` set |
| `sm_share_earned(order)` | when forfeited: min(share, paid out) — what was already paid stays earned, and only a later reduction goes below it; otherwise the share when received ≥ invoice total, else min(share, paid out) — so a higher share after a payout is earned only once the supermarket has paid the new total, and a lower one at once |
| `sm_share_owed(order)` | earned − paid out. Above zero: payable. Below zero: an **adjustment** taken off the distributor's next payout, forfeited order or not; for a closed distributor, owed to Charis and recovered by hand (§6.3) |
| `sm_share_status(order)` | checked in this order: `none` (no distributor); `paid_out` (anything paid out, owed 0 — also when forfeited later, since shares already paid are never affected); `adjusted` (owed below 0); `forfeited` (forfeited, owed 0 — the cause shown is the earliest set); `nothing` (share 0 and nothing paid out: a cancelled or ₦0 order); `due` (owed above 0); `pending` |
| `sm_complete(order)` | cancelled, written off, or delivered with balance ≥ 0 |
| `sm_account_credit(account)` | Σ over its orders of max(0, balance): what Charis owes the account |
| `sm_account_owed(account)` | Σ over its delivered orders, not cancelled or written off, of max(0, −balance) |
| `distributor_owes_charis(distributor)` | −Σ of their orders' owed amounts below zero. It is taken off the next payout where one comes; where none can (the distributor is closed, or nothing is pending or due for them), staff recover it by hand; `admin_sm_payouts` and the portal treat an approved distributor's negative owed the same whether or not the order is forfeited with a recovery. Recoveries already count through `sm_paid_out` |

- **Adjustments are not stored separately.** A short delivery, return, re-price or charge change after a payout lowers the share; `sm_share_owed` becomes negative, and the payout screen lists it with the `distributor_reason` of the invoice version that lowered it (**Decision:** taken off the next payout, with the reason). When several versions add to one adjustment, each version's reason is listed.
- **A removed payment after a payout** claws nothing back (**Decision**, 4 Dec 2026: payments are recorded only once the money has arrived): once anything is paid out, `sm_share_earned` stays at least min(share, paid out), so only a lower share gives an adjustment.
- **Days and weeks.** "To deliver this week" means a delivery date from today to today + 6, in Lagos dates; "delivery date passed" means a delivery date before today and the order not delivered or cancelled. All dates use `private.clock_now()` in `Africa/Lagos`.
- **Who owes us** (`admin_sm_owed`) returns one row per account, oldest unpaid delivery first: Σ unpaid balance of delivered orders that are not cancelled or written off (gross: credit on other orders is not netted off; it is shown separately), the count of those orders, the oldest `delivered_on`, and days since it (Lagos dates; the delivery day is 0). Filters: the account's `state`, and any branch's linked distributor.
- **Statement** (the function `admin_sm_statement(account, from, to)`, admin check inside): one row per event in date order — each invoice version (the change in total it made: v1 the full total, later versions the difference), payment, correction, void, refund, credit moved in or out, write-off, write-off undone — with the running balance; with a `from` date, an opening "Balance brought forward". The account page shows three labelled figures: "Delivered, unpaid" (`sm_account_owed`, the same as Who owes us), "Charis owes (credit)" (`sm_account_credit`) and "Balance" (the statement's closing balance, which also counts invoices not yet delivered). A write-off appears on the statement as its own line ("Written off ₦X") that brings that order's counted debt to 0; the statement still shows the invoice it wrote off. A cancel appears as the ₦0 version it issues.

## 6. Rules the functions enforce

### 6.1 Orders

- Only an `active` account and one of its branches, whose outlet has a name, town, street address and phone. Every line's variant has a supermarket price; quantities are whole numbers from 1 (**Decision**, 5 Dec 2026: Phase 1 minimums and steps do not apply). At least one line.
- **Prices from the list only** (**Decision:** no per-order price or discount): `create_sm_order` and `change_sm_order` take variant ids and quantities, never prices. They also take `shown_total` and `shown_share`, the invoice total and share the screen showed. The idempotency key is checked first (a repeat with the same request returns the first result, even if prices changed since); then, if the figures worked out now differ from those shown, they refuse with "Prices changed since this screen opened. Reload", keeping what staff typed. `change_sm_order` also takes `outlet_id` and `distributor_part`: it can move the order to another branch of the same account before delivery, while the share is pending and no payout line of a payout not voided exists. A move copies the new branch's snapshot and its approved distributor (or none, part 0); the part is the one staff confirm (suggested half, at most the margin). The old distributor's pending share simply moves (no forfeit), with an event. `sm_orders.outlet_id` and `branch_snapshot` are in its allowed columns for this only, and the new invoice version shows the new branch.
- Issuing an invoice version with something owed needs the bank account to be ready (ARCHITECTURE §5.5) and takes the bank lock `for share`, as Phase 1 does; so while the account is not ready, a short delivery or return on an order with money owed is refused with the Phase 1 "bank account not ready" message and staff wait until the lead developer and the admin setting match. A version with nothing owed (paid, or ₦0) is issued without it.
- `change_sm_order` keeps each existing line's copied prices; a new line copies the current list prices. It and cancel are refused once a payout line of a payout not voided exists. `reprice_sm_order(id, expected_version, reason, distributor_reason)` (**Decision**, 4 and 5 Dec 2026) copies the current supermarket and distributor prices onto every line and issues a new version, also after a payout: a lower share becomes an adjustment, a higher one is earned once the new total is paid (§5).
- `issue_sm_invoice_copy(id, expected_version, reason)` issues a new version with the same billed lines (after payments, so the PDF shows what was received, or after a bank account change).
- **Bank account changes.** `can_read_sm_invoice` allows a download only of the current version (for a cancelled order, its ₦0 "Cancelled" version, so staff can send it), and, when something is owed, only while its `bank_snapshot` equals the account in force (ARCHITECTURE §5.5). Supermarket invoices with money owed and another account appear in the `sm_new_version` queue of `admin_sm_queue_counts`, cleared by `issue_sm_invoice_copy`. A PDF lost after a restore from backup is re-made the same way.
- Delivery date: from today in Lagos. Changing it needs a reason; the old date is kept.
- Delivered on: not in the future, not before the order was entered. Delivered quantities from 0 to ordered. Any lower quantity needs a reason and issues a new invoice version.
- A return: up to delivered − returned for that line, reason required, new invoice version. An invoice can reach ₦0 but never below.
- Cancel: before delivery, with a reason, and with no payout line of a payout not voided. `cancel_sm_order(id, expected_version, reason, refund_on, refund_note, money_sent_back)` issues a ₦0 version whose PDF reads "Cancelled. Nothing is owed. Do not pay the earlier invoice." and can be downloaded and, when anything was received (a prepaid order), records the refund of the payments received in the same transaction; `money_sent_back` must be true then. Credit moved in from another order is not refunded: the cancel voids those credit moves in the same transaction, so the credit goes back to the order it came from. No payment can be recorded on a cancelled order. **Proposed:** reopen a cancelled order with nothing delivered; it returns to `invoiced` with a new version at its lines and keeps its old dates in `sm_delivery_dates`. Reopening applies the entry rule again: if the order's distributor is no longer approved or no longer the branch's link, the order gets the branch's current approved distributor (the `distributor_part` argument, suggested at half, confirmed by staff) or none (part 0).
- Write-off (**Decision**, 5 Dec 2026): `write_off_sm_order(id, expected_version, reason)` on a delivered order with balance below 0 sets `written_off_at` and `written_off_kobo` (the debt), which completes the order and forfeits its share; `undo_sm_write_off(id, expected_version, reason)` clears only those two columns when the money later arrives. Other forfeits on the order are unaffected. While an order is written off, every function that changes its money or lines is refused (payments, corrections, refunds, credit moves, returns, re-price, change, charge change, undo delivery); staff undo the write-off first.
- Undo delivery (**Proposed**): only with no return since and no payout of its share; clears the quantities and goes back to `scheduled`, issuing a new invoice version at the ordered quantities.

### 6.2 Delivery charge and the distributor's part

- **Decision:** `delivery_charge_kobo` is Charis's cost. It is **not** on the supermarket invoice and is not in `sm_invoice_total`.
- `distributor_part_kobo`: 0 when there is no distributor; otherwise 0 ≤ part ≤ charge, and part ≤ margin at the moment it is entered or changed. If a later change, re-price, short delivery or return lowers the margin below the part, `sm_share` floors at 0 and the part is left as it was.
- **Decision:** the screen suggests half the charge; the function stores what staff enter.
- `set_sm_delivery_charge(id, expected_version, charge, part, reason, distributor_reason)` changes either amount with a reason, also after a payout (**Decision**, 5 Dec 2026); the share moves as for a re-price (§5).

### 6.3 Distributor link

- **Decision:** the link is on the branch. `set_branch_distributor(outlet_id, distributor_id, reason, expected_version)` needs an **approved** distributor or null and a reason, and affects new orders; saving the distributor already linked does nothing and forfeits nothing. It never reads or writes `outlets.distributor_id` (**Decision**, 4 Dec 2026: the two links are separate). **Decision** (5 Dec 2026): it sets `forfeited_unlinked_at` and `forfeited_unlink_event` on the old distributor's orders for that branch that are not cancelled and not already unlink-forfeited.
- **Restore after a mistaken unlink** (**Decision**, 5 Dec 2026): `restore_unlinked_shares(outlet_id, unlink_event_id, reason)`, admin, clears `forfeited_unlinked_at` on the orders that unlink forfeited, while their distributor is approved. It does not change the branch's current link.
- An order copies the branch's distributor at entry **only if that distributor is approved**; otherwise the order has no distributor and the branch page says to link another or none. `create_sm_order`, `set_branch_distributor` and `change_sm_order_distributor` take the distributor row `for share` first (§10), so they cannot interleave with a close. `change_sm_order_distributor` (**Proposed**) moves an order to an approved distributor or none, with a reason, while its share is pending (not due) and no payout line exists for it, so a share on the payouts screen cannot move away; it only changes `distributor_id` and the part (to a distributor: a part staff confirm, suggested half, at most the margin; to none: 0), records an event (the old distributor had nothing paid or due on it), and sets no forfeit.
- **Closed distributors are not paid** (**Decision**, 4 Dec 2026). The replaced `close_distributor` (with `shown_forfeit_kobo`) in the same transaction sets `forfeited_closed_at` and `forfeited_close_event` on **every** order of that distributor that is not cancelled and whose `forfeited_closed_at` is empty (an earlier close keeps its own stamp) — pending, due, paid out or adjusted. Because a forfeited order earns min(share, paid out) (§5), shares already paid out are untouched (owed 0), nothing more is paid, a payout voided later pays nothing, and only a reduction after a payout leaves the distributor owing Charis (**Decision**, 5 Dec 2026: recorded, recovered by hand). The close dialog first shows the number and ₦ total of unpaid shares that will be forfeited (the function `admin_sm_forfeit_preview(distributor_id)`); the close is refused when `shown_forfeit_kobo` is given and no longer equals that total.
- **Restore after a mistaken close** (**Decision**, 5 Dec 2026): `restore_forfeited_shares(distributor_id, close_event_id, parts jsonb, reason)`, admin, only while the distributor is approved again, clears `forfeited_closed_at` on the orders that close forfeited and records an event. **Decision** (5 Dec 2026): it also gives the distributor to the orders entered between that close and the reopen for branches linked to them at the time of the restore that have no distributor, are not cancelled and have no payout line. `parts` gives each such order's distributor part: the screen fills in half the charge (at most the margin) and staff confirm or change each one (**Decision**, 5 Dec 2026). Forfeits by an unlink or a write-off are not touched.
- The payout screen offers no payout to a distributor who is not approved; a payout already sent to one is recorded only as an exception (§6.5).

### 6.4 Payments

- `record_sm_payment(id, expected_version, method, received_on, amount, ref, bank_amount, manual_payer, manual_statement_line, manual_reason, shared_with, shared_reason, similar_to, similar_reason, bank_checked, note)` needs an amount above zero and a date not in the future. A transfer needs `bank_checked` and either a bank reference or the manual route (payer, statement line, reason, and the similar-credit check of ARCHITECTURE §7.4). A cheque needs `bank_checked` (cleared), the drawer bank and the cheque number; its key is `CHQ:` + bank + number, kept apart from transfer references, so one cheque cannot be recorded twice and two banks' cheques with the same number do not clash. `bank_amount` is at least `amount`. `record_sm_payment` also takes `cheque_bank` and `cheque_number` (stored on `sm_payments`). `record_sm_payment` is refused on a cancelled order. Money that arrives for one is recorded with `record_sm_received_after_cancel(id, expected_version, method, received_on, amount, ref, bank_checked, refunded_on, refund_note, money_sent_back)`, admin: it writes the payment (so its reference or cheque is claimed under the one-reference rule) and its refund in one transaction, so received is unchanged and the balance stays 0; the statement shows both lines ("Received after cancelling", "Refunded").
- **Decision:** payments may be recorded before delivery.
- **Decision** (4 Dec 2026): a payment is recorded only once the money has arrived (a cheque once cleared). The screen says so beside the method.
- **One reference, one use, across both kinds of customer** (**Decision**, 5 Dec 2026). `ref_key` is normalised as in ARCHITECTURE §7.4. The migration replaces `private.check_credits` with the same arguments: `shared_with` and `similar_to` stay `uuid[]` of order ids, from either `orders` or `sm_orders`; it searches `payment_credits` and `sm_payments` together, keeps the "refunded" exclusion for both (for a supermarket order: cancelled with its refund recorded), and its `orders` result gains `kind` (`distributor` / `supermarket`) with each invoice number read from the right table. Phase 1 `record_payment` and `correct_payment` call it unchanged, so a supermarket reference blocks a distributor payment and the other way round, under the same advisory locks; the live admin shows the other use by its invoice number, as today. The similar-credit check for manual credits covers `sm_payments` too. The parts of one bank credit may never add up to more than the whole credit.
- `record_sm_refund(id, expected_version, amount, refunded_on, note, money_sent_back, reason)` and `void_sm_refund(refund_id, expected_version, reason)`.
- `correct_sm_payment(payment_id, expected_version, amount, received_on, ref, bank_amount, cheque_bank, cheque_number, reason)` records a correction row that replaces the original's figures, with the same checks as a new payment; `void_sm_payment(payment_id, expected_version, reason)` removes one. Both keep the original and need a reason. Neither is allowed when the order's received would fall below its refunds plus the credit already moved out of it: staff void those first. `record_sm_refund` needs `money_sent_back` true, a date not in the future, and is at most the order's credit; `void_sm_refund` undoes one with a reason. Every function here takes the order's `expected_version`; a credit move takes both orders' versions.
- **Credit** (**Decision**, 4 Dec 2026): an overpaid order is complete and its extra is the account's credit. `move_sm_credit(from_order, from_version, to_order, to_version, amount, reason)` applies it to another order of the same account, at most the source order's credit and the target's amount owed; `void_sm_credit_move(move_id, from_version, to_version, reason)` undoes one. Both lock the two orders in id order.

### 6.5 Payout account and payouts

- `set_payout_account(bank, name, number, expected_version)`: the distributor only (`approved_distributor_id()`), with a sign-in **made in the last 10 minutes** (the portal asks them to sign in again, by password or Google, just before saving, keeping what they typed; **Decision**, 4 Dec 2026). The rule reads the `created_at` of the session's `auth.sessions` row if a new sign-in creates a new row, otherwise the timestamp of the password or OAuth entry in the token's `amr` claim; build step 1 checks which on the local stack and this line is updated. A stale sign-in is refused with `NotAllowed` and the detail `sign_in_again`, which the new portal shows as "Sign in again to save this. What you typed is kept." The number is 10 digits. Each save writes `payout_account_history` (with the new version) and an email job ("Your payout account was changed"), raises `version`, and sets `changed_at`.
- The replaced `update_profile` applies the same fresh-session rule when the phone changes, writes the old and new phone to `distributor_events`, and queues the "phone changed" email. Until the new portal is released, the live portal shows its general "We couldn't reach Charis" message for this refusal; that short window is accepted (§13.1).
- **Trusted number** (`distributors.trusted_phone`): set by the replaced `decide_distributor` to the phone on file only when the outcome is `approved` and the column is still empty; a reopen never sets or changes it. The migration leaves it empty for distributors approved before Phase 3 (a phone could have been changed in the live portal since approval); staff confirm each one's number and set it with `trust_distributor_phone` before their first payout, and the payout screen says so. It changes only through `trust_distributor_phone(distributor_id, phone, check_method, reason, expected_version)` (**Decision**, 5 Dec 2026): admin, after checking the number another way (`check_method`: called the trusted number, in person, or by video), with a reason, an event and an email to the distributor. A portal phone change never moves it. The payout screen shows it, and the current phone when it differs.
- `record_payout(idem_key, distributor_id, lines jsonb, total_sent, phone_called, phone_confirmed, account_version_paid, account_paid, paid_on, method, reference, exception_reason)` — recorded **after** the money is sent, as exactly what was sent; it never refuses because something changed after the money left (**Decision**, 5 Dec 2026, confirmed by the owner that day):
  - refuses only what cannot be a true record: an order that was never this distributor's (judged on the order's events), a line amount of zero, `total_sent` not the sum of `lines` or not above zero, a `paid_on` in the future, or a key reused with a different request. Every rule that was not met makes it an **exception** instead: it is recorded with an `exception_reason`, flagged, and listed in the `payout_exception` queue until an admin reviews it with `review_payout_exception(id, expected_version, note)`. The exception cases are: the distributor is no longer approved; `trusted_phone` is empty; `phone_called` is not `trusted_phone` (normalised); `phone_confirmed` is false; there was no saved payout account (then the account actually paid is typed in and stored as the snapshot); a line is more than that order owed when recorded (a share paid twice, or more than due, including when the bank amount sent was more than the shares); or the order has since moved to another distributor (the line stays owed to Charis by this distributor).
  - `account_version_paid` is the account version the screen showed when staff paid; the payout copies that version from `payout_account_history` and sets `account_changed_after_call` when it is no longer the current one, so a payout already sent is never left unrecorded;
  - locks the distributor row, the payout account row and each order in id order; `lines` is `[{order_id, amount}]`. A positive amount is what staff paid for that order (the screen sends whole shares); a negative amount is an adjustment the screen showed. Each line is recorded as sent: if it is more than the order's owed, the excess becomes a negative owed (taken off later or recovered); if a share changed or an adjustment appeared after the screen, or an adjustment was left out, the difference stays in `sm_share_owed` and shows on the payouts screen and the distributor's admin page. The screen always includes every adjustment it shows and staff cannot remove them (DESIGN §2.6);
  - the screen offers no payout whose total would be zero or less (adjustments then wait for later shares);
  - when the bank amount sent differs from the screen's total, staff change line amounts to match what was sent: less than a share leaves the rest due; more becomes an exception with the excess owed to Charis. A payout recorded with the wrong amount is replaced with `replace_payout(id, expected_version, lines, total_sent, reason)`, which voids it and records the corrected one in one transaction, keeping both and emailing once;
  - stores `phone_called` as given and `trusted_phone_at_record`; writes an event and an email job.
- `correct_payout_details(id, expected_version, reference, paid_on, method, reason)`, admin, corrects a mistyped reference, date or method on a payout that really went out; the original values stay in its event, and lists and the weekly check use the corrected ones.
- `void_payout(id, expected_version, reason, money_not_sent)` voids the whole payout and makes its shares owed again. It is only for a payout recorded by mistake whose money did not go out: `money_not_sent` must be true. If the money did go out, the payout stays; any overpayment shows as owed to Charis and is recorded with `record_distributor_recovery` when it comes back.
- `record_distributor_recovery(distributor_id, lines jsonb, received_on, method, reference, reason)` and `void_distributor_recovery(id, expected_version, reason)`, admin, record money a distributor paid back, against the orders it settles (`lines` is `[{order_id, amount}]`, each at most what that order owes Charis; `received_on` not in the future). They feed `sm_paid_out`, so the same amount is never also taken off a payout. The distributor's admin page shows `distributor_owes_charis` for any distributor, closed or not.

## 7. Access

| Object | Signed out | Distributor | Admin |
|---|---|---|---|
| `sm_*` tables, `variant_sm_prices`, `payout_lines`, `distributor_payouts`, `distributor_recoveries`, `payout_account_history` | — | — | read (through `admin_*` views), change only through functions |
| `payout_accounts` | — | own row through `my_payout_account` | read |
| `my_sm_shares` | — | rows where `distributor_id = approved_distributor_id()`; payout references only of payouts not voided | — |
| `my_sm_branches` | — | own linked branches, including ones with no orders: business name, branch name, town, state, order count | — |
| `my_payouts`, `my_payout_lines` | — | own, payouts not voided | — |
| `my_owed_to_charis` | — | own: the amount they owe Charis, with each order's invoice number and distributor reason, and recoveries recorded | — |
| `admin_sm_orders`, `admin_sm_accounts`, `admin_sm_owed`, `admin_sm_payouts`, `admin_sm_totals`, `admin_sm_queue_counts`, and the functions `admin_sm_statement` and `admin_sm_forfeit_preview` | no rows | no rows | read |

- **What a distributor sees of an order** (**Decision**, PRD AC-37.3): `my_sm_shares` returns invoice number, account name, branch name, town and state, delivery status and date, payment status word, current invoice total, margin, their delivery part, share, share status and the payout it was in. Never the supermarket's contacts, payment references, internal notes, the other price, or earlier invoice versions. An adjustment shows the **distributor reason** of the invoice version that caused it: short deliveries, returns and re-prices take a separate `distributor_reason` field, labelled "Shown to the distributor if this reduces their share", apart from the staff-only reason.
- **Supermarket prices are admin only.** A distributor sees margins per order, not the supermarket price list.
- Every view and function follows ARCHITECTURE §5.3: `security_barrier` customer views with explicit columns, `security_invoker` admin views with `where is_admin()`, grants listed and checked by pgTAP, owner-only helpers in `private`.
- Supermarkets have no login, so there is nothing for them to call. `anon` gets nothing new.

## 8. Functions

Same pattern as ARCHITECTURE §7: one transaction; lock, then check the caller, then the key or the version; write the event and any email job; return only what the caller may read.

| Function | Caller | Does | PRD |
|---|---|---|---|
| `save_sm_account(id, fields, expected_version, confirm_duplicate)` | admin | create or edit; a name equal to another account's after lower-casing and removing spaces and punctuation, or a phone (E.164) equal to another account's or branch's, needs `confirm_duplicate`; switching to `branch` billing refused with more than one branch | FR-30 |
| `close_sm_account`, `reopen_sm_account` `(id, expected_version, reason)` | admin | close refused with any order not complete, or with credit held (`sm_account_credit` above 0) | §5.1 |
| `add_sm_branch(account_id, outlet_id, distributor_id, expected_version, confirm_duplicate)`, `remove_sm_branch(outlet_id, expected_version, reason)` (refused while any order of the branch is open or has a share pending, due or adjusted) | admin | outlet on no other account; the outlet's phone (E.164) equal to another account's phone or another account's branch phone needs `confirm_duplicate`; a `branch` account takes one; remove refused with open orders | FR-30 |
| `set_branch_distributor(outlet_id, distributor_id, reason, expected_version)` | admin | §6.3 | AC-30.7 |
| `set_sm_price(variant_id, price_kobo, expected_version)` | admin | history by trigger; the screen warns when not above the distributor price | FR-31 |
| `create_sm_order(idem_key, account_id, outlet_id, lines[], delivery_charge, distributor_part, shown_total, shown_share)` | admin | §6.1, §6.2; copies prices, an approved distributor and snapshots; invoice v1 | FR-32 |
| `change_sm_order(id, expected_version, outlet_id, lines[], distributor_part, shown_total, shown_share, reason)` | admin | before delivery, no payout line; branch move only within the account while the share is pending; new invoice version | AC-32.3 |
| `reprice_sm_order(id, expected_version, reason, distributor_reason)` | admin | copies current prices; new version; any status except cancelled, also after a payout | AC-32.7 |
| `issue_sm_invoice_copy(id, expected_version, reason)` | admin | same lines, new version | AC-34.1, AC-34.4 |
| `set_sm_delivery_charge(id, expected_version, charge, part, reason, distributor_reason)` | admin | §6.2 | AC-32.6 |
| `change_sm_order_distributor(id, expected_version, distributor_id, distributor_part, reason)` | admin | §6.3 (Proposed) | §6.6 |
| `set_sm_delivery_date(id, expected_version, date, reason)` | admin | → `scheduled` | FR-33 |
| `mark_sm_delivered(id, expected_version, delivered_on, received_by, quantities[], reason, distributor_reason)` | admin | → `delivered`; new version if any is lower (both reasons then required) | AC-33.2 |
| `undo_sm_delivery(id, expected_version, reason)` | admin | §6.1 (Proposed) | AC-33.3 |
| `record_sm_return(id, expected_version, line_no, qty, reason, distributor_reason)`, `void_sm_return(return_id, expected_version, reason)` | admin | new invoice version each | AC-33.4 |
| `cancel_sm_order(id, expected_version, reason, refund_on, refund_note, money_sent_back)`, `reopen_sm_order(id, expected_version, distributor_part, reason)` | admin | §6.1; cancel issues a ₦0 version, refunds payments and voids credit moved in |
| `record_sm_received_after_cancel(...)` (arguments in §6.4) | admin | cancelled orders only | AC-32.5 | AC-32.5 |
| `write_off_sm_order`, `undo_sm_write_off` `(id, expected_version, reason)` | admin | §6.1 | AC-33.6 |
| `record_sm_payment(...)` (arguments in §6.4) | admin | §6.4 | FR-35 |
| `replace_payout(id, expected_version, lines, total_sent, reason)` | admin | §6.5 | AC-36.2 |
| `record_weekly_payout_check(week_start, matched, unmatched_note)` | admin | writes a row in `payout_checks` (week, matched count, note, who, when; append-only, admin read only); an unmatched debit is noted and followed up outside the app until it can be recorded as a payout | §11 |
| `correct_sm_payment`, `void_sm_payment`, `record_sm_refund`, `void_sm_refund`, `move_sm_credit`, `void_sm_credit_move` (arguments in §6.4) | admin | §6.4 | FR-35 |
| `set_payout_account(bank, name, number, expected_version)` | distributor | §6.5 | AC-38.2 |
| `trust_distributor_phone(distributor_id, phone, check_method, reason, expected_version)` | admin | §6.5 | AC-36.6 |
| `restore_forfeited_shares(distributor_id, close_event_id, parts, reason)`, `restore_unlinked_shares(outlet_id, unlink_event_id, reason)` | admin | §6.3 | AC-36.6 |
| `record_distributor_recovery(...)`, `void_distributor_recovery(id, expected_version, reason)` | admin | §6.5 | AC-36.7 |
| `review_payout_exception(id, expected_version, note)` | admin | marks a payout exception reviewed, with an event | AC-36.2 |
| `record_payout(...)`, `void_payout(id, expected_version, reason, money_not_sent)` (arguments in §6.5) | admin | §6.5 | FR-36 |
| `public.can_read_sm_invoice(id)`, `public.can_make_sm_invoice_pdf(id)` | authenticated (admin check inside) | download check: admins only, current version only, allowed bank account when something is owed; Retry check | FR-34 |
| `public.sm_invoice_for_pdf(id)`, `public.finish_sm_invoice_pdf(id, sha256)` | service role (`invoice-pdf`) | the Phase 1 pattern for `sm_invoices` (PostgREST exposes only `public`); an insert trigger on `sm_invoices` calls `invoice-pdf` with `{kind: 'supermarket', id}`; supermarket PDFs not ready after 5 minutes appear in `admin_sm_queue_counts` with Retry, which sends `kind` | FR-34 |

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
- Every other function sends the `version` the screen showed (a credit move, both orders' versions; a payout void, the payout's). A stale call changes nothing and returns the current state ("Changed by … at …"). `record_payout` is the exception: it records money already sent (§6.5).
- **Lock order:** caller's `admins` row → bank lock and settings (when issuing an invoice with something owed) → distributor row (payouts and closing) → account → branch (outlet) row → order (two orders: sorted by id) → payment reference advisory locks (sorted) → payout account → orders in a payout (sorted by id).
- `record_payout` and any order change that moves a share (`change_sm_order`, `reprice_sm_order`, `cancel_sm_order`, `mark_sm_delivered`, `record_sm_return`, `void_sm_return`, payments, refunds, credit moves, `set_sm_delivery_charge`, `change_sm_order_distributor`) lock the order, so a payout uses the share as it stands after the change, or the change waits for the payout.
- `close_distributor` locks the distributor row, then that distributor's orders in id order, before forfeiting. `record_payout`, `create_sm_order`, `set_branch_distributor`, `change_sm_order_distributor` and `restore_forfeited_shares` take the distributor row first (`for share`, or `for update` to forfeit or restore; `set_branch_distributor` takes the old distributor `for update` when it forfeits), so none of them can interleave with a close. `create_sm_order`, `change_sm_order` and `reopen_sm_order` take the branch row `for share` before copying its link, and `set_branch_distributor` takes it `for update`, so an order cannot copy a link being changed.
- `set_payout_account` and `record_payout` both lock the payout account row. A payout recorded after the account changed is kept, with the account version that was actually paid and `account_changed_after_call` set (§6.5).

## 11. Notifications

Through `notification_jobs` and `send-notifications` (ARCHITECTURE §9). Phase 1's rules key distributor emails on (`distributor_id`, `order_id`), and treat a job with no order as an approval email. Phase 3's emails have no Phase 1 order, so the migration changes them:

- `notification_jobs` gains `payout_id` (nullable) and `about` (`order`, `review`, `payout`, `payout_account`, `phone`). Existing rows are set from `order_id`; the replaced `stamp_email` sets `about` on new rows the same way when the inserting function leaves it null, so unchanged Phase 1 functions keep working.
- `replace_older_emails` replaces only jobs with the same `distributor_id`, `about` and `order_id`/`payout_id`, so a payout-account email never cancels a payout or approval email.
- `job_still_true`: its "a newer job exists" check is keyed on the same (`distributor_id`, `about`, `order_id`/`payout_id`); new branches: `payout` — the payout is not voided (for "recorded") or is voided (for "voided"); `payout_account` and `phone` — the job is the latest unsent one of its kind for that distributor.
- The replaced `resend_notification` copies `payout_id` and `about`, so a resent payout email is still decided by its payout.

| Event | To | Content |
|---|---|---|
| Payout recorded | distributor | amount, date, the last four digits of the account paid, link to the portal; never the full number (**Decision**, 4 Dec 2026) |
| Payout voided | distributor | that a payout was withdrawn: its amount, date and the last four digits of the account, link to the portal |
| Payout account changed | distributor | when it changed, "If this wasn't you, contact Charis now", no account details. Only the latest unsent one is sent; when it replaced an unsent one it says "changed more than once" |
| Phone changed | distributor (to the email on file) | when it changed, the same warning, no numbers |
| Trusted phone changed by staff | distributor | that Charis will now call a new number, the last two digits only, "If this wasn't you, contact Charis now" |

Supermarkets receive nothing (**Decision**, 5 Dec 2026: staff send the invoice PDF themselves).

**Admin queues** (`admin_sm_queue_counts`, a new view beside the unchanged `admin_queue_counts`, shown on the admin home as tiles with the count and the age of the oldest item). This is the one list; DESIGN §2 and PRD AC-35.3 refer to it:

| Queue | Tile | Leaves when |
|---|---|---|
| `sm_pdf` | Supermarket invoices not ready | the PDF is made (Retry) |
| `sm_new_version` | Invoices needing a new version | an updated copy is issued (its reason notes that the supermarket was phoned that the old details are void) |
| `sm_late_delivery` | Delivery date passed | delivered, re-dated or cancelled |
| `sm_credit` | Charis holds credit | refunded or applied |
| `payout_changed` | Payout details changed | the next payout |
| `payout_exception` | Payout exceptions to review | an admin marks it reviewed |
| `trusted_phone_missing` | No trusted number (shares due) | an admin trusts a number |
| `owed_to_charis` | Distributors owing Charis | recovered or taken off a payout |
| `payout_check_overdue` | Weekly payout check overdue | `record_weekly_payout_check` within the last 7 days |

The daily check in ARCHITECTURE §11.1 adds these tiles, done by the admin who does that check (today the owner, the only staff member). A **weekly check** is added too, each Monday by the same admin, recorded with `record_weekly_payout_check`: each bank debit to a distributor in the past week matches a recorded payout, and each payout matches a debit; a debit with no payout is recorded at once (as an exception if the rules were not met). Before sending any payout, staff look at the bank statement for a debit to that distributor since the last recorded payout; the payout screen shows "Last recorded payout to Ade Foods Ventures: 3 Dec, ₦24,000".


## 12. Tests

- **pgTAP, access:** every new table, view and function × signed out, signed in with no role, pending, declined, approved (linked and not), another distributor, closed, admin, admin without `aal2`. A distributor sees only their own shares, branches (including a linked branch with no orders) and payouts and none of the hidden columns (§7); nobody but an admin reads supermarket prices.
- **pgTAP, money:** the worked example in PRD §6.6 (₦240,000 → ₦192,000, share ₦37,000 → ₦29,000); delivery part above the charge and above the margin refused; a short delivery pushing the margin below the part floors the share at 0; no-distributor orders have no share; supermarket price at or below distributor price, and a null distributor price, give no margin on that line; a ₦0 invoice is `paid` with share 0.
- **pgTAP, append-only:** update and delete refused on `sm_events`, `payout_account_history` and `sm_invoices` (other than `superseded_at` and PDF columns); only the `voided_*` columns of the voidable tables change, once.
- **pgTAP, prices and cancel:** re-price and delivery-charge changes after a payout lower the share as an adjustment and a higher share waits until the new total is paid; a prepaid order is cancelled with its refund in one step; `close_sm_account` refused with 1 kobo of credit and allowed after it is refunded; switching to branch billing with two branches refused; a cheque without `bank_checked` refused; a manual transfer without payer, statement line or reason refused; `bank_amount` below `amount` refused; a ₦0 invoice with money received is `overpaid`, share `nothing`.
- **pgTAP, boundaries:** received of invoice total − 1 kobo (`part_paid`, share `pending`), exactly the total (`paid`, `due`) and + 1 kobo (`overpaid`, `due`, credit 1 kobo); delivery date yesterday (refused) and today (allowed), with `private.clock_now()` set to 23:30 and to 00:30 Lagos time on the boundary day; "this week" counts today to today + 6 and "passed" starts at yesterday; `delivered_on` tomorrow and before entry (refused); quantity 0 and 1.5 refused; payment dated tomorrow refused; a repeated payment, return or refund with the same version refused; "days since" is 0 on the delivery day.
- **pgTAP, cycle:** every function × every status; returns above delivered refused; cancel after a payout line refused; a cancelled order has invoice total 0, refuses `record_sm_payment` and offers only its ₦0 "Cancelled" version to download; `record_sm_received_after_cancel` leaves received and the account balance unchanged and claims its reference; cancelling an order with credit moved in voids the move and returns the credit to its source; re-price on an invoiced order; `change_sm_order`, `reprice_sm_order` and cancel refused once a payout line exists; payment before delivery makes the share due; a return after a payout gives `adjusted` and a negative `sm_share_owed`, included automatically and used once in the next payout; voiding that return makes it payable again; a payout that would total zero or less refused; void payout makes shares owed again; removing a payment after a payout claws nothing back; a short delivery or a return with the bank account not ready succeeds when nothing is owed; credit moved between two orders of one account, refused across accounts and above the credit; a refund and a credit move voided.
- **pgTAP, distributors:** an order for a branch whose distributor is closed has no distributor; closing a distributor with one paid-out, one due and one pending order gives owed 0, 0 and 0 and status `paid_out`, `forfeited`, `forfeited`; the pending one paid in full after a reopen stays forfeited; a return after the close gives a negative owed shown in `distributor_owes_charis`, reduced by a recovery; a payout voided after the close pays nothing; reopening leaves them forfeited until `restore_forfeited_shares`, which restores only that close's forfeits and gives the distributor to orders entered during the closure; unlinking forfeits the old distributor's unpaid shares on the branch and `restore_unlinked_shares` restores them; write-off then close then undo write-off stays forfeited (closed); unlink then write-off then undo stays forfeited (unlinked); a close refused when `shown_forfeit_kobo` no longer matches; a reopen does not change `trusted_phone`; Phase 2's six-argument close-with-hide call still works; `change_sm_order_distributor` moves the order to the new distributor with a confirmed part, sets no forfeit, sets the part to 0 when moved to none, and is refused after a payout line; a second close does not re-stamp orders an earlier close forfeited, so restoring the second leaves the first's forfeits; reopening a cancelled order whose distributor was closed or unlinked gives it the branch's current distributor or none; `undo_sm_delivery` is refused after a return or a payout line and issues a version at the ordered quantities; `reopen_sm_order` is refused once anything was delivered; a payout with another distributor's order refused (a payout for a closed distributor is an exception, below); `delete_draft_outlet` refuses an outlet that is a branch; `set_branch_distributor` leaves `outlets.distributor_id` unchanged.
- **pgTAP, references:** a bank reference on a distributor order and then a supermarket order refused without `shared_with`, and the same in the other order (through Phase 1 `record_payment`); parts above the whole credit refused. One cheque number recorded twice is refused; a manual transfer whose bank amount is less than the sum of its shared parts is refused.
- **pgTAP, payouts:** a payout recorded for a closed distributor, with an empty trusted number, or with a number that is not trusted is kept only with an `exception_reason`, stores both the number called and the trusted number, and stays in `payout_exception` until `review_payout_exception`; a share lowered, an adjustment added after the screen, or an adjustment left out leaves the difference owed and visible; a line above the owed amount leaves the excess as a negative owed; exceptions also for `phone_confirmed` false, no saved payout account (the typed account is stored) and a line above what the order owes; refused: a line of zero, a `paid_on` tomorrow, `total_sent` not the sum of the lines or zero, an order of another distributor, the same key with a different request; `void_payout` refused without `money_not_sent`; the account changed after the call is recorded with `account_changed_after_call`; `trust_distributor_phone` moves the trusted number, records `check_method` and queues its email; the migration leaves `trusted_phone` empty for already-approved distributors and `trusted_phone_missing` lists those with shares due; `decide_distributor` sets it on a new approval only and a reopen leaves it unchanged. `correct_payout_details` keeps the original values in the event.
- **pgTAP, recoveries:** a recovery settles named orders and raises their owed toward 0; a recovery line above what the order owes is refused; after a recovery, a reopen and restore, the next payout does not take the same amount off again; voiding a recovery puts the amount back.
- **pgTAP, branches and prices:** `change_sm_order` moves an order to a branch with another distributor (part confirmed, snapshot and invoice show the new branch), to a branch with none (part 0), refused to another account's branch, refused when the share is due or after a payout line; `set_branch_distributor` with the same distributor changes nothing; `remove_sm_branch` refused while a share is pending, due or adjusted; `create_sm_order` repeated with the same key after a price change returns the first order; `change_sm_order` refused when a distributor price changed after the screen; `record_payout` with a line for an order moved away after the screen is an exception; `replace_payout` voids and re-records in one step; `record_weekly_payout_check` records an event and clears the overdue tile.
- **pgTAP, boundaries (more):** a delivered quantity above ordered refused and 0 accepted; an order refused for a closed account, a variant with no supermarket price, an outlet missing name, town, address or phone, or no lines, and accepted for a draft or hidden outlet; a refund at the credit accepted and at credit + 1 kobo refused; a credit move at the target's owed accepted and at + 1 kobo refused; a transfer without `bank_checked` refused; `write_off_sm_order` refused before delivery or with balance 0 or above.
- **pgTAP, owed to Charis:** `my_owed_to_charis` shows the owed amount with orders and reasons, drops after a recovery, and shows nothing of another distributor; an approved distributor's negative owed on an unlink-forfeited order is taken off the next payout and not listed for recovery.
- **Concurrency (more):** `create_sm_order` against `set_branch_distributor` on the same branch (the order gets either the old link, then forfeited, or the new one); `create_sm_order` against `restore_forfeited_shares`; `change_sm_order_distributor` against `record_payout`.
- **pgTAP, voids and credit:** a payment voided while the share is due puts it back to pending and drops the payable total; a payment void or correction refused while credit moved out of the order or refunds would exceed what remains; a refund or recovery dated tomorrow refused; a voided payout no longer blocks change or cancel ("a payout line of a payout not voided"); money arriving for a cancelled order is refunded and shown; a cheque number reused at the same bank refused and at another bank accepted; `create_sm_order` refused when the price list changed after the screen.
- **pgTAP, written off:** a payment, return, re-price, change, refund or credit move on a written-off order is refused; after `undo_sm_write_off` the payment is accepted and the credit is right.
- **pgTAP, statement:** a fixture with v1, a short-delivery v2, a part payment, a correction, a void, a refund, a credit move, a write-off, its undo and a cancel, compared with a hand-worked table of every row and running balance; an opening "Balance brought forward" with a `from` date; the closing balance equals the sum of `sm_balance` over the account's orders.
- **pgTAP, emails:** a resent payout email is still decided by its payout; a Phase 1 job inserted without `about` gets it; each new email is claimed and sent, not skipped, with a pending approval email and a pending order email for the same distributor present; a payout-account change does not cancel a pending payout email; a payout email contains the last four digits and not the full number.
- **pgTAP, profile:** `set_payout_account` and a phone change in `update_profile` accepted with a sign-in 9 minutes 59 seconds old, refused at 10 minutes 1 second, and accepted again after signing in again, by password and by Google; account numbers of 9 and 11 digits and with a letter refused.
- **Concurrency (separate connections):** `create_sm_order` against `close_distributor` for the same distributor (the order either has no distributor or is forfeited); two payouts for the same share; a payout against a return on the same order; a payout against `set_payout_account`; a payout against `close_distributor`; two `record_sm_payment` calls with one reference on two orders; a supermarket payment and a Phase 1 payment with one reference; `create_sm_order` twice with one key and the same request (one order) and with one quantity changed (refused); two payouts for the same share with different keys (both recorded; the second is an exception and leaves the excess owed to Charis); `record_payout` against `void_sm_payment` on the same order (either the void waits and the payout pays the earned share, or the payout waits and the void then leaves the share paid out).
- **Playwright, admin:** write off a debt and undo it; cancel a prepaid order with its refund; close a distributor with the forfeit preview, then reopen and restore; trust a new phone; record a payout exception; new account (both billing modes, duplicate warning, switching to branch billing refused with two branches), add branches, link a distributor, enter an order, change it, re-price it, set and change the date, deliver short, record a part-payment and the rest, see the share become due, record a return, an overpayment and its credit applied to the next order, pay the distributor (trusted-number tick, changed-account and changed-phone warnings, adjustments fixed), statement totals, Who owes us. Order page and payment at 375 px.
- **Playwright, portal:** My supermarkets hidden for an unlinked distributor and shown for a linked branch with no orders; totals and statuses (waiting, due, paid, adjusted, forfeited); adjustment with its distributor reason; the no-payout-account prompt; payout list; payout account save after signing in again, confirmation and email job.
- **Acceptance criteria to tests:**

| AC | Proved by |
|---|---|
| 30.1–30.7 | pgTAP accounts (duplicate rule on save and on adding a branch, the statement fixture for 30.5, billing switch, events with old and new values, reference unique and never reused); Playwright admin accounts |
| 31.1–31.3 | pgTAP `set_sm_price` and its `settings_history` row; Playwright prices column and warning |
| 32.1–32.7 | pgTAP cycle and boundaries; concurrency for 32.2 and 32.4; Playwright new order, change, re-price, stale save keeps typing (375 px) |
| 33.1–33.6 | pgTAP dates, delivery, returns, write-off; Playwright To deliver list shows address and phone |
| 34.1–34.4 | PDF tests; pgTAP `can_read_sm_invoice` and the bank-change queue |
| 35.1–35.4 | pgTAP payments, credit, `admin_sm_owed` filters, oldest-first order and day count, the gross owed total, `admin_sm_totals` and `admin_sm_queue_counts` values on a seeded fixture; Playwright amount fields start empty |
| 36.1–36.7 | pgTAP payouts, exceptions, void, detail corrections, trusted phone, restores, recoveries, `admin_sm_payouts` due, pending, adjustment and payable values on a seeded fixture; Playwright payout screen, trust phone, restore |
| 37.1–37.4 | pgTAP `my_sm_shares` and `my_sm_branches` columns (no staff reason, no contacts); Playwright portal totals on a seeded fixture |
| 38.1–38.4 | pgTAP payout lines and emails; Playwright payouts list and account save |

- **PDF:** the supermarket invoice's version number, issue date, branch, "may have been replaced" line and bank account when something is due; the cancelled version's text; the supermarket invoice's amounts, "Received when issued", "Paid" with no bank account when nothing is due, and no delivery charge, lead time or dealer reference, asserted as values; a request with no `kind` still renders a distributor invoice.

## 13. Build and release order

| Step | What |
|---|---|
| 1 | Migration, grants, money functions and pgTAP (local) |
| 2 | `invoice-pdf` supermarket kind and the five emails (built in SQL) |
| 3 | Admin: prices column, accounts and branches, orders and delivery, payments, Who owes us (with Playwright) |
| 4 | Portal: payout account, My supermarkets, payouts; admin payouts and the distributor tab |
| 5 | Full cycle test (PRD §13) on the local stack |
| 6 | After Phase 1 is live and Phase 2's outlets are in production: release as in §13.1. Staff set supermarket prices, create accounts from existing outlets and link distributors before entering orders |

Phase 3 needs Phase 1's production database and Phase 2's `outlets`, so it goes live after both. It can be built locally at any time after Phase 2's migration exists.

### 13.1 Production release

Follows "Releases after launch" in ARCHITECTURE §11.1.

- **Compatibility.** The replaced objects (§2) keep their names, arguments and results, so the live apps keep working while the database is ahead of them: `check_credits` refuses more reuse, never less; `notification_jobs` only gains nullable columns; `update_profile` adds a check only when the phone changes (until the new portal is out, the live portal shows its general "We couldn't reach Charis" message for it; accepted, §6.5); `delete_draft_outlet` and `close_distributor` (Phase 2's exact arguments) only refuse or record more; `decide_distributor`, `stamp_email` and `resend_notification` only set or copy new columns; `admin_queue_counts` is unchanged, so the live admin's strict queue list keeps parsing. `invoice-pdf` treats a request without `kind` as a distributor invoice and is deployed first.
- **Order.** Confirm last night's backup → build a local database from the live migration set and run pgTAP → deploy `invoice-pdf` (it accepts requests with and without `kind`) → `supabase db push` → Retry any unsent jobs → release the admin, then the portal (`release` fast-forward). `send-notifications` is unchanged. Between `supabase db push` and the admin release (and after any rollback of the admin), staff do not close distributors or use the §5.1 close-and-reopen procedure, because the live admin's close has no forfeit preview.
- **Success signal.** In CI, the whole Phase 1 and Phase 2 pgTAP suite passes against the final migration set; after the push, staff resend one old email and record one test-free read (open an existing distributor order and its invoice) in production; `/version.json` on both apps; `check:auth` updated for the new grants and passing; an anonymous call to a new function refused; one supermarket invoice PDF generated on the hosted proof stack; on that stack, each of the five new emails sent through `send-notifications` to a test address and received.
- **Way back.** Redeploy the previous functions and roll the Workers back; repair the database with a forward migration. Nothing in `sm_*` or the payout tables is dropped. While `invoice-pdf` is rolled back, supermarket PDFs wait in `sm_pdf` and are retried after it is redeployed.
- **Restore from backup** (adds to ARCHITECTURE §8): supermarket PDFs are not in the backup; re-make each current one with `issue_sm_invoice_copy`. Also move `private.sm_account_ref_seq` forward, and before reopening, check every distributor payout since the backup against the bank statement, re-entering any payout that was sent, so a distributor is not paid twice. Before any supermarket work or payout after a restore, re-enter every supermarket order, delivery, return, payment, refund and write-off made since the backup, from the invoices sent, the delivery notes and the bank statement, and check each account's balance against them.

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
| §11.1 Daily check | The admin queues in §11 here, and the weekly bank-to-payout check |
| §5.1 Profile changes | Charis phones the trusted number (§6.5 here), not the number on file; after the close-and-reopen for a lost mailbox, if the distributor has forfeited shares from that close, run Restore shares |
| §5.5 Bank account lock, "account details never go in emails" (and the same line in CLAUDE.md) | Exception: payout emails show the last four digits of the account paid (**Decision**, 4 Dec 2026) |
| §4.2 Actions with lasting effect | Gains the Phase 3 actions listed in DESIGN §1 here |
| docs/DESIGN.md §4 and §9 | The confirmation row gains the Phase 3 actions (DESIGN §1 here), approved by the owner on 5 Dec 2026 |
| §9 Email content | The rule that the app's text never states an amount gains one exception: the payout email states the amount sent and the last four digits of the account (**Decision**, 4 Dec 2026) |
| §7 Removing personal data | Also replace a removed distributor's `payout_accounts` and `payout_account_history` fields and `trusted_phone`; keep `distributor_payouts.account_snapshot` (a business record of money sent) with the number cut to its last four digits. Supermarket contacts (`sm_accounts` contact name, phone, email, and the account snapshots on orders) are replaced the same way when a supermarket asks; invoices keep the business name |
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
| A wrong price is fixed by correcting the list and re-pricing the order (revised 5 Dec 2026: also after a payout) | §6.1 |
| Closed or unlinked distributors are not paid; their unpaid shares are forfeited to Charis | §6.3 |
| The Phase 3 branch link and the Phase 2 outlet link are separate | §4.1, §6.3 |
| Sign in again to change the payout account or phone; staff phone the trusted number; changes always emailed; no second approver | §6.5, §11 |
| A payout email shows the last four digits of the account paid | §11 |

Decided by the owner on 5 December 2026, answering the second review (PRD §11, §12):

| Decision | Where |
|---|---|
| Shares forfeited by a mistaken or procedural close can be restored after reopening, with a reason | §6.3 |
| A new phone becomes trusted only when staff check it and mark it, with a reason; emailed | §6.5 |
| An unpaid debt can be written off with a reason; the distributor is not paid on it | §6.1 |
| Unlinking a branch forfeits the old distributor's unpaid shares on it | §6.3 |
| A closed distributor who owes Charis is recorded as owing, recovered by hand | §5, §6.3 |
| Prices and delivery charges can be corrected after a payout; a lower share comes off the next payout | §5, §6.1, §6.2 |
| The money and access rules first written as Proposed are confirmed | PRD §12 |
| A branch unlinked by mistake can have its forfeited shares restored, like a mistaken close ("A") | §6.3 |
| Restoring after a mistaken close also gives the distributor to unpaid orders entered for their branches during the closure | §6.3 |
| A payout already sent whose checks fail is recorded with a reason and flagged for review, never refused | §6.5 |
| Orders given back by a restore carry half the delivery charge as the distributor's part, filled in for staff to confirm or change | §6.3 |
| The Phase 1 two-step confirmation is extended to the Phase 3 money actions (DESIGN §1) | DESIGN §1 |

Choices made in this document, which the owner can change: payouts are recorded after the money is sent, as what was sent (PRD §6.7); a cancelled prepaid order refunds in the same step; existing distributors get their trusted number from staff before their first payout; the duplicate-name rule ignores case, spaces and punctuation; "this week" is today to today + 6.

Technical choices made here, which the owner can change:

| Choice | Why |
|---|---|
| Separate `sm_*` tables rather than adding supermarkets to Phase 1 `orders` | The two cycles run in opposite orders (pay first vs deliver first); one table would weaken Phase 1's status rules |
| Adjustments are worked out, not stored | One source for what is owed; nothing to keep in step |
| Supermarket prices in their own table | Distributors can read Phase 1 prices; supermarket prices stay admin only |
