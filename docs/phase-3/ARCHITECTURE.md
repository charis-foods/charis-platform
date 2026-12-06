# Supermarket Orders and Distributor Earnings (Phase 3) — Architecture

**Status:** Draft v17, 6 December 2026 (v17: the supermarket's order number (LPO), a receipt rendered on request once an invoice is paid in full, and Charis's TIN, owner, 6 December 2026: `sm_orders.lpo_number`, `sm_invoices.lpo_number` and `charis_tin`, `set_sm_lpo_number`, `create_sm_order`'s defaulted `lpo_number`, the `receipt` action of `invoice-pdf`, `can_read_sm_receipt` and `sm_receipt_for_pdf`, the LPO cause of `admin_sm_stale_copies`, §2, §4.2, §6.1, §8, §15; v16: the supermarket money fixes, owner, 6 December 2026: `create_sm_order` checks the prices, distributor and branch version the screen showed; a size with no ordering unit or pack size is refused; the distributor reason only when the order has a distributor; `payout_lines.reason`; restores give back only the confirmed orders with typed parts; attempt keys per exact request; the two new admin views, §1, §4 to §8, §10; v15: the "branch linked" and "money due" emails, the money-due figure as the net, and `my_voided_payouts.settled_kobo`, owner, 6 December 2026, §7, §11, §15). Built (PR #27); v14 records the owner's yes of 6 December 2026 to the invoice PDF and statement review fixes (out-of-date copies, re-making a lost PDF, the shared 5-minute PDF rule, the PDF contents, the file map entry for `invoice-pdf`, §2, §6.1, §11, §12; and the payout phone numbers in the §14 removal row); v13 records the owner's decisions of 6 December 2026 that the records never show a distributor money as owed when it is not, and that staff can edit them: Void with a choice of "did not get this money" or "got this money; the record was wrong", "Settled outside the site" for any share or held adjustment, and undo of a settlement (§4.3, §5, §6.5, §7, §15); v12 records the owner's answer of 6 December 2026 on review round 2 (the Void tick is "{name} did not receive this money"), the correction's order locks and version bump, and more builder choices in §15; v11 records the owner's answers of 6 December 2026 on the review of PR #39 (void only when the money did not go out, Settled by hand blocks voids and cannot be undone, the typed payout account kept for 1 hour on the device, a neutral void email) and moves the builder's own choices to the choices list in §15; v10 adds the owner's follow-up decisions of 5 December 2026 (payout email method, a typed payout account kept through a password reset, void a whole payout, no correction without a share, no forfeit email, "Settled by hand", §15); v9 records the owner's decisions on the build review (§15) and that §14 is applied to `docs/ARCHITECTURE.md` v18. v2–v7 applied six five-reviewer reviews of PR #26 and the owner's answers; v8 simplifies Phase 3 with the owner on 5 December 2026: rare cases are handled by hand, not by the system (§15).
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
  A->>DB: create_sm_order(key, account, branch, lines, charge, part, shown prices, shown distributor, branch version)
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
| `supabase/migrations` | One migration for the new tables, grants, views and functions below, with pgTAP tests. Needs Phase 1's migrations and Phase 2's `outlets`. It also **replaces these existing objects** (each stays compatible with the apps already live, §13.1): `private.check_credits` (searches `sm_payments` too, §6.4), `private.replace_older_emails` and `private.job_still_true` (payout email families, §11), `notification_jobs` (new nullable `payout_id` and `about` columns, new template values), `public.update_profile` (a phone change needs a fresh sign-in and queues an email, §6.5), `private.decide_distributor` (sets the trusted phone on approval, §6.5), `private.stamp_email` (sets `about`) and `public.resend_notification` (copies `payout_id` and `about`), `public.delete_draft_outlet` (refuses an outlet that is a branch), and Phase 2's `public.close_distributor(id, expected_version, customer_message, internal_note, hide_linked_outlets, shown_outlet_ids)`, dropped and recreated with one more defaulted argument, `shown_forfeit_kobo bigint default null`, as Phase 2 did when it added `shown_outlet_ids`; a call with the six old arguments still works (also forfeits unpaid shares, §6.3). `distributors` gains the nullable `trusted_phone`, `trusted_phone_set_at` and `trusted_phone_reason`, and the `distributor_events.type` check gains `phone_changed`, `phone_trusted`, `shares_forfeited`, `shares_restored` and `payout_account_changed` (a payout correction is an `sm_events` row). Each replaced function starts from its latest definition in the live migration set (for example `resend_notification` from `20261203000600`, `job_still_true` and `stamp_email` from `20261203000100`, `close_distributor` from `20261204000100`). `admin_queue_counts` is **not** changed: the live admin parses its queue names strictly, so the supermarket queues are a new view, `admin_sm_queue_counts` (§11) |
| `supabase/functions/invoice-pdf` | Takes `kind` (`distributor` or `supermarket`) with the invoice id; **a request without `kind` is a distributor invoice**, so the live Phase 1 trigger keeps working while the two deploy separately. The supermarket kind reads `public.sm_invoice_for_pdf`, finishes with `public.finish_sm_invoice_pdf` (PostgREST exposes only `public`), and has its own snapshot schema and text: account, branch, delivered quantities, the version number and issue date, "Received when issued", "Amount due" and the copy's paid line ("Paid in full. Nothing is owed on this invoice.", or "This copy shows payments received up to {date}. If you have paid since then, ask Charis for an updated copy before paying."). A `remake` action, accepted only from the database for a supermarket invoice whose PDF is ready, uploads a file only when none is stored and finishes with `public.finish_sm_invoice_remake`, which records the new fingerprint (owner, 6 December 2026). It prints no lead time, no dealer reference and no delivery charge; the transfer narration is the account reference and the invoice number. Stored at `invoices/sm/{invoice_id}.pdf`. It prints "LPO number" and, with the seller, "TIN: …" when the version's snapshot has them. A `receipt` action (owner, 6 December 2026), accepted only with a staff session and `kind: supermarket`, takes the **order** id, asks `public.can_read_sm_receipt` as that user, reads `public.sm_receipt_for_pdf` and returns the receipt PDF (`receipt.ts`) straight away as `receipt.pdf`; nothing is stored (§6.1) |
| `supabase/functions/send-notifications` | No change: emails are built in SQL (subject and text in the job's payload), so the six new emails (§11) need only database code |
| `apps/admin` | New `src/supermarkets/` (routes in §7). Settings › Prices gains the supermarket price column. The distributor page gains a Supermarkets tab. The home page gains three figures |
| `apps/portal` | New `src/supermarkets/` (My supermarkets, Payouts). Profile gains the payout account card |
| `packages/shared` | `lib/money.ts` gains `shareOf(lines, part)` for on-screen previews only; `lib/rpc.ts` gains typed wrappers; status labels for the new badges |
| `apps/website` (the public website) | No change |

## 3. Principles carried over

The platform rules hold unchanged (ARCHITECTURE §1). The ones that matter most here:

- **The database works out every amount.** Screens show previews; invoice totals, margins, shares and balances are computed in Postgres from copied prices and recorded quantities. No function accepts a total, a margin or a share from the browser. The one exception is a payout's lines: they record what staff actually sent from the bank (§6.5), and the database checks them against the distributor's orders.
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
| `sm_orders` | `id`, `order_number` and `invoice_number` (from Phase 1's `private.order_number_seq` and `private.invoice_number_seq`; **Decision:** one invoice number series, and sharing the order series too is a technical choice so no number is used twice), `account_id`, `outlet_id`, `idempotency_key` (unique), `request_hash`, `distributor_id` (copied from the branch when that distributor is approved, otherwise null), `forfeited_closed_at` and `forfeited_close_event` (set by a close, §6.3), `forfeited_unlinked_at` and `forfeited_unlink_event` (set by a branch unlink), `written_off_at`, `written_off_kobo` (the debt written off), `write_off_reason` — three separate causes, each set and cleared only by its own functions; an order's share is **forfeited** while any of them is set, `delivery_charge_kobo`, `distributor_part_kobo` (§6.2), `account_snapshot`, `branch_snapshot`, `seller_snapshot`, `status` (`invoiced` / `scheduled` / `delivered` / `cancelled`), `delivery_date`, `delivered_on`, `received_by`, `entered_by`, `version`, timestamps, `lpo_number` (the supermarket's order number, optional, trimmed, 1 to 60 characters, owner, 6 December 2026) |
| `sm_order_lines` (`keep_fixed`, except `qty_ordered`, `qty_delivered`, `qty_returned` and `removed`, which only the change, delivery and return functions write) | `order_id`, `line_no`, `variant_id`, `product_name`, `variant_label`, `ordering_unit`, `units_per_ordering_unit` (copied), `sm_unit_price_kobo`, `dist_unit_price_kobo` (copied; null when the variant has no distributor price, which counts as no margin), `qty_ordered`, `qty_delivered` (null until delivered), `qty_returned` (default 0), `removed` (a line taken off before delivery) |
| `sm_invoices` | `id`, `order_id`, `version_no` (unique together), `issued_at`, `issued_by`, `reason` (staff only), `distributor_reason` (shown to the distributor when this version lowers their share), `lines jsonb` (each line's billed quantity, supermarket price, distributor price and total), `total_kobo`, `margin_kobo`, `bank_snapshot`, `received_at_issue_kobo`, `pdf_status`, `pdf_sha256`, `pdf_ready_at`, `superseded_at`, `lpo_number` and `charis_tin` (copied from the order and from settings when the version is issued; null on versions issued before 6 December 2026) |
| `sm_returns` | `order_id`, `line_no`, `qty`, `reason`, `distributor_reason` (empty when the order has no distributor, (owner, 6 December 2026)), `by`, `at`, `voided_at`, `voided_by`, `void_reason` |
| `sm_payments` | `order_id`, `method` (`transfer` / `cash` / `cheque`), `received_on`, `amount_kobo` (above zero), `bank_txn_ref` (null for a manual credit), `ref_key`, `bank_amount_kobo` (at least `amount_kobo`), `manual_payer`, `manual_statement_line`, `manual_reason` (a transfer with no reference, as ARCHITECTURE §7.4), `shared_with uuid[]` (other order ids, distributor or supermarket), `shared_reason`, `similar_to uuid[]`, `similar_reason`, `bank_checked` (true for a transfer or a cheque: "arrived" or "cleared"), `note`, `by`, `at`, `corrects`, `voided_at`, `voided_by`, `void_reason` |
| `sm_refunds` | `order_id`, `amount_kobo`, `refunded_on`, `note`, `by`, `at`, `voided_at`, `voided_by`, `void_reason` |
| `sm_credit_moves` | an account's credit applied from one order to another of the same account: `from_order_id`, `to_order_id`, `amount_kobo` (above zero), `reason`, `by`, `at`, `voided_at`, `voided_by`, `void_reason` |

**Append-only.** `sm_events`, `payout_account_history` and `sm_invoices` (except `superseded_at` and the PDF columns) take the Phase 1 `keep_fixed` trigger. `sm_orders` takes it too, allowing only `status`, `delivery_date`, `delivered_on`, `received_by`, the charge and part, `distributor_id`, the forfeit and write-off columns, `lpo_number`, `version` and `updated_at`; its snapshots never change. The voidable tables allow only these, through their functions: `sm_payments`, `sm_refunds`, `sm_returns`, `sm_credit_moves` — the `voided_*` columns, once; `distributor_payouts` — the `voided_*` columns, once, and `version`. A payout is corrected by `correct_payout`, which voids it and records the corrected one in one transaction (`corrects` points at the original), so both stay.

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
| `distributor_payouts` | `id`, `distributor_id`, `idempotency_key` (unique), `request_hash`, `paid_on`, `method`, `reference`, `account_snapshot` (bank, name, number; the saved account's `version` when one was paid, or the account staff typed when none was saved), `phone_number_called` (as given), `trusted_phone_at_record` (possibly empty), `account_changed_after_call`, `phone_confirmed`, `total_kobo` (above zero), `corrects` (the payout this one corrects), `correct_reason`, `version`, `recorded_by`, `recorded_at`, `voided_at`, `voided_by`, `void_reason` |
| `payout_checks` | `id`, `period_from`, `period_to`, `matched`, `note` (any bank debit with no payout, followed up by hand), `done_by`, `done_at`; one row per check |
| `payout_lines` | `payout_id`, `order_id`, `amount_kobo` (may be negative: an adjustment), `reason` (for an adjustment, the distributor reason saved when the line is recorded, (owner, 6 December 2026)), unique on (`payout_id`, `order_id`) |
| `sm_adjustment_settlements` | a share or held adjustment **settled outside the site** (**Decision**, owner, 5 December 2026; any share, with undo, owner, 6 December 2026): `id`, `order_id`, `kind` (`share`: a due share settled, lowers what is owed; `adjustment`: a held negative adjustment settled, raises it to 0; rows from before the change are `adjustment`, their old meaning), `amount_kobo` (above zero; `kind` gives the direction), `note` (staff only), `by`, `at`, `payout_id` (the payout voided as "got this money", when the settlement came from that void), `undone_at`, `undone_by`, `undo_reason`. Rows are never deleted and only the undo columns can be set (`keep_fixed`); admin read only |

## 5. Money rules

Each rule is one SQL function in `private`, used by every view and function, so the screens, the PDF and the tests all read the same figures.

| Function | Rule |
|---|---|
| `sm_invoice_total(order)` | 0 for a cancelled order; otherwise Σ billed quantity × `sm_unit_price_kobo` (current invoice) |
| `sm_margin(order)` | Σ billed quantity × max(0, `sm_unit_price_kobo` − coalesce(`dist_unit_price_kobo`, `sm_unit_price_kobo`)) — a null distributor price gives no margin |
| `sm_share(order)` | 0 without a distributor or when cancelled; otherwise max(0, margin − `distributor_part_kobo`) (**Decision**, 5 Dec 2026: never negative). A change, short delivery or return that drops the margin below the part floors the share at 0; the part is not changed |
| `sm_received(order)` | Σ payments not voided + Σ credit moved in − Σ credit moved out − Σ refunds (moves and refunds not voided) |
| `sm_balance(order)` | received + `written_off_kobo` (when written off) − invoice total: below zero the supermarket owes; above zero the account holds that much **credit** (§6.4) |
| `sm_payment_status(order)` | checked in this order: `cancelled`; `written_off`; `overpaid` (balance above 0); `paid` (balance 0, including a ₦0 invoice with nothing received); `unpaid` (nothing received); `part_paid` |
| `sm_paid_out(order)` | Σ `payout_lines` of payouts not voided |
| `sm_settled(order)` | Σ active settlements (not undone), signed: + `amount_kobo` for `share`, − `amount_kobo` for `adjustment` (owner, 6 December 2026) |
| `sm_forfeited(order)` | any of `forfeited_closed_at`, `forfeited_unlinked_at`, `written_off_at` set |
| `sm_share_earned(order)` | when forfeited: min(share, paid out + settled) — what was paid or settled stays earned (Charis may choose to pay a closed distributor outside the app and record it); otherwise the share when received ≥ invoice total, else min(share, paid out + settled) |
| `sm_share_owed(order)` | earned − paid out − settled (**Decision**, owner, 6 December 2026: a share is owed only when Charis's records say it is unpaid and unsettled). A `share` settlement lowers it; an `adjustment` settlement raises a negative amount to 0. Above zero: payable, and the `record_payout` cap uses the same terms (share − paid out − settled), so the amount shown as due is always payable. Below zero: an **adjustment** (a return after a payout) taken off the distributor's next payout. **Decision** (5 Dec 2026): distributors never owe Charis; an adjustment with no later payout is settled outside the app and is not chased (§6.5) |
| `sm_share_status(order)` | checked in this order: `none` (no distributor); `paid_out` (anything paid out or settled, owed 0 — also when forfeited later, since shares already paid are never affected; the portal words it "Settled outside the site" when only settled); `adjusted` (owed below 0); `forfeited` (forfeited, owed 0 — the cause shown is the earliest set); `nothing` (share 0 and nothing paid out: a cancelled or ₦0 order); `due` (owed above 0); `pending` |
| `sm_complete(order)` | cancelled, written off, or delivered with balance ≥ 0 |
| `sm_account_credit(account)` | Σ over its orders of max(0, balance): what Charis owes the account |
| `sm_account_owed(account)` | Σ over its delivered orders, not cancelled or written off, of max(0, −balance) |

- **Adjustments are not stored separately.** A return after a payout lowers the share; `sm_share_owed` becomes negative, and the payout screen lists it with the `distributor_reason` of the invoice version that lowered it (**Decision:** taken off the next payout, with the reason). When several versions add to one adjustment, each version's reason is listed. Once an adjustment is in a payout, that payout line keeps the reason it was recorded with (`payout_lines.reason`), so a later return never changes the reason shown against an earlier payout (owner, 6 December 2026).
- **A removed payment after a payout** claws nothing back (**Decision**, 4 Dec 2026: payments are recorded only once the money has arrived): once anything is paid out, `sm_share_earned` stays at least min(share, paid out), so only a lower share gives an adjustment.
- **Days and weeks.** "To deliver this week" means a delivery date from today to today + 6, in Lagos dates; "delivery date passed" means a delivery date before today and the order not delivered or cancelled. All dates use `private.clock_now()` in `Africa/Lagos`.
- **Who owes us** (`admin_sm_owed`) returns one row per account, oldest unpaid delivery first: Σ unpaid balance of delivered orders that are not cancelled or written off (gross: credit on other orders is not netted off; it is shown separately), the count of those orders, the oldest `delivered_on`, and days since it (Lagos dates; the delivery day is 0). Filters: the account's `state`, and any branch's linked distributor.
- **Statement** (the function `admin_sm_statement(account, from, to)`, admin check inside): one row per event in date order — each invoice version (the change in total it made: v1 the full total, later versions the difference), payment, correction, void, refund, credit moved in or out, write-off, write-off undone — with the running balance; with a `from` date, an opening "Balance brought forward". The account page shows three labelled figures: "Delivered, unpaid" (`sm_account_owed`, the same as Who owes us), "Charis owes (credit)" (`sm_account_credit`) and "Balance" (the statement's closing balance, which also counts invoices not yet delivered). A write-off appears on the statement as its own line ("Written off ₦X") that brings that order's counted debt to 0; the statement still shows the invoice it wrote off. A cancel appears as the ₦0 version it issues.

## 6. Rules the functions enforce

### 6.1 Orders

- **Mark delivered from Invoiced** (**Decision**, 5 Dec 2026, build review): `mark_sm_delivered` also accepts an order with no delivery date and sets `delivery_date` to `delivered_on`; undoing that delivery returns the order to Delivery date set with that date.

- Only an `active` account and one of its branches, whose outlet has a name, town, street address and phone. Every line's variant has a supermarket price; quantities are whole numbers from 1 (**Decision**, 5 Dec 2026: Phase 1 minimums and steps do not apply). At least one line.
- **Prices from the list only** (**Decision:** no per-order price or discount): `create_sm_order` and `change_sm_order` take variant ids and quantities, never prices. **Decision** (5 Dec 2026): an order is never re-priced, never moved to another branch or distributor, and never reopened; a wrong order is cancelled before delivery and entered again.
- Issuing an invoice version with something owed needs the bank account to be ready (ARCHITECTURE §5.5) and takes the bank lock `for share`, as Phase 1 does; so while the account is not ready, a short delivery or return on an order with money owed is refused with the Phase 1 "bank account not ready" message and staff wait until the lead developer and the admin setting match. A version with nothing owed (paid, or ₦0) is issued without it.
- `change_sm_order` keeps each existing line's copied prices; a new line copies the current list prices. **Decision** (5 Dec 2026): it is refused once any payment not voided is recorded on the order, or after delivery; extra goods go on a new order.
- `issue_sm_invoice_copy(id, expected_version, reason)` issues a new version with the same billed lines (after payments, so the PDF shows what was received, or after a bank account change).
- **Bank account changes.** `can_read_sm_invoice` allows a download only of the current version (for a cancelled order, its ₦0 "Cancelled" version, so staff can send it), and, when something is owed, only while its `bank_snapshot` equals the account in force (ARCHITECTURE §5.5). Supermarket invoices with money owed and another account appear in the `sm_new_version` queue of `admin_sm_queue_counts`, cleared by `issue_sm_invoice_copy`. A copy is also out of date when the money received has changed since it was issued: `admin_sm_stale_copies` lists both causes, `can_read_sm_invoice` refuses either, and `sm_new_version` counts them. A PDF lost after a restore from backup is re-made from its saved version with `remake_sm_invoice_pdf` (staff, with a reason, audited); a file still stored is never replaced (owner, 6 December 2026). While an order is written off, `can_read_sm_invoice` refuses its copy and `remake_sm_invoice_pdf` refuses to make it again; undoing the write-off lifts both (owner, 6 December 2026).
- **LPO number and TIN (owner, 6 December 2026).** `create_sm_order` takes an optional `lpo_number` (trimmed; at most 60 characters with at least one letter or number, otherwise `invalid_fields`); it is part of the request hash only when given, so an earlier request's key still matches. `set_sm_lpo_number(id, expected_version, lpo_number)` changes or clears it (an empty value clears it), refused on a cancelled or written-off order, with an `lpo_number_set` event. Each invoice version copies the order's LPO number and the Charis TIN in settings when it is issued. A copy whose LPO number differs from the order's is out of date: `admin_sm_stale_copies` lists it with cause `lpo`, `can_read_sm_invoice` refuses it and `sm_new_version` counts it; `issue_sm_invoice_copy` clears it. A TIN change, like the other seller details, leaves issued copies as they are.
- **Receipt (owner, 6 December 2026).** `private.sm_receipt_ok(order)` is true only for an order that is not cancelled or written off, whose current version is not cancelled and has a total above ₦0, with a balance of exactly ₦0, no refund and no credit moved out not voided, and whose current version's LPO number equals the order's. `can_read_sm_receipt(order_id)` is that check for an admin; `sm_receipt_for_pdf(order_id)` (service role) returns the order's snapshots, the current version's number and LPO number, the TIN saved now, the total, the amount received, each payment and each credit moved in (date, method, reference, amount) and the date paid in full (the latest of those dates, as every row adds money), or null when the check fails. The "paid in full on" date is the latest payment date counted (the latest `received_on`, or the day a credit was moved in), even when a payment recorded later carries an earlier date; a payment with no reference (cash, or a cheque saved with no bank or number) gives a null reference, which the PDF prints as "None". Receipts are made on request and not stored: a receipt only restates records, every request checks them again, so nothing can go out of date, and no storage, fingerprint or remake is needed. Its number is the invoice number ("Receipt for CHR-INV-…").
- Delivery date: from today in Lagos. A wrong date is corrected with a reason (an event records the old date).
- Delivered on: not in the future, not before the order was entered. Delivered quantities from 0 to ordered. Any lower quantity needs a reason and issues a new invoice version.
- A return: up to delivered − returned for that line, reason required, new invoice version. An invoice can reach ₦0 but never below.
- Cancel: before delivery only (**Decision**, 5 Dec 2026: a delivered order is never cancelled), with a reason. `cancel_sm_order(id, expected_version, reason, refund_on, refund_note, money_sent_back)` issues a ₦0 version whose PDF reads "Cancelled. Nothing is owed. Do not pay the earlier invoice." (downloadable) and, when anything was received, records the refund of `sm_received` in the same transaction; `money_sent_back` must be true then. It is refused while credit moved in from another order is not voided ("Undo the applied credit first"). No payment can be recorded on a cancelled order.
- Write-off (**Decision**, 5 Dec 2026): `write_off_sm_order(id, expected_version, reason)` on a delivered order with balance below 0 sets `written_off_at` and `written_off_kobo` (the debt), which completes the order and forfeits its share; `undo_sm_write_off(id, expected_version, reason)` clears only those two columns when the money later arrives. Other forfeits on the order are unaffected. While an order is written off, every function that changes its money or lines is refused (payments, corrections, refunds, credit moves, returns, charge change, undo delivery); staff undo the write-off first.
- Undo delivery: only with no return since and no payout of its share; clears the quantities and goes back to `scheduled`, issuing a new invoice version at the ordered quantities.

### 6.2 Delivery charge and the distributor's part

- **Decision:** `delivery_charge_kobo` is Charis's cost. It is **not** on the supermarket invoice and is not in `sm_invoice_total`.
- `distributor_part_kobo`: 0 when there is no distributor; otherwise 0 ≤ part ≤ charge, and part ≤ margin at the moment it is entered or changed. If a later short delivery or return lowers the margin below the part, `sm_share` floors at 0 and the part is left as it was.
- **Decision:** the screen suggests half the charge; the function stores what staff enter.
- `set_sm_delivery_charge(id, expected_version, charge, part, reason, distributor_reason)` changes either amount with a reason, refused once a payout line of a payout not voided exists for the order.

### 6.3 Distributor link

- **Decision:** the link is on the branch. `set_branch_distributor(outlet_id, distributor_id, reason, expected_version)` needs an **approved** distributor or null and a reason, and affects new orders; saving the distributor already linked does nothing and forfeits nothing. It never reads or writes `outlets.distributor_id` (**Decision**, 4 Dec 2026: the two links are separate). **Decision** (5 Dec 2026): it sets `forfeited_unlinked_at` and `forfeited_unlink_event` on the old distributor's orders for that branch that are not cancelled and not already unlink-forfeited.
- **Restore after a mistaken unlink** (**Decision**, 5 Dec 2026): `restore_unlinked_shares(outlet_id, unlink_event_id, reason)`, admin, clears `forfeited_unlinked_at` on the orders that unlink forfeited, while their distributor is approved. It does not change the branch's current link.
- An order copies the branch's distributor at entry **only if that distributor is approved**; otherwise the order has no distributor and the branch page says to link another or none. `create_sm_order` and `set_branch_distributor` take the distributor row `for share` first (§10), so they cannot interleave with a close.
- **Closed distributors are not paid** (**Decision**, 4 Dec 2026). The replaced `close_distributor` (with `shown_forfeit_kobo`) in the same transaction sets `forfeited_closed_at` and `forfeited_close_event` on **every** order of that distributor that is not cancelled and whose `forfeited_closed_at` is empty (an earlier close keeps its own stamp) — pending, due, paid out or adjusted. Because a forfeited order earns min(share, paid out) (§5), shares already paid out are untouched (owed 0), nothing more is paid, a payout voided later pays nothing, and a return after a payout is an adjustment on the next payout, if any. The close dialog first shows the number and ₦ total of unpaid shares that will be forfeited (the function `admin_sm_forfeit_preview(distributor_id)`); the close is refused when `shown_forfeit_kobo` is given and no longer equals that total.
- **Restore after a mistaken close** (**Decision**, 5 Dec 2026): `restore_forfeited_shares(distributor_id, close_event_id, parts jsonb, reason, shown_orders uuid[])`, admin, only while the distributor is approved again, clears `forfeited_closed_at` on the orders that close forfeited and records an event. **Decision** (5 Dec 2026): it also gives the distributor to the orders entered between that close and the reopen for branches linked to them at the time of the restore that have no distributor, are not cancelled and have no payout line. These orders are the rows of `admin_sm_restore_candidates`, the one list both the screen and the function use. `parts` gives each such order's distributor part, typed by staff with no default, at most the charge and the margin. `shown_orders` is the list the confirmation showed; when the orders the restore would give back differ, it answers `orders_changed` and changes nothing (owner, 6 December 2026). Forfeits by an unlink or a write-off are not touched.
- The payout screen offers no payout to a distributor who is not approved. **Decision** (5 Dec 2026): if Charis pays one anyway outside the app, staff record it from the distributor's page and it is accepted.

### 6.4 Payments

- `record_sm_payment(id, expected_version, method, received_on, amount, ref, bank_amount, manual_payer, manual_statement_line, manual_reason, shared_with, shared_reason, similar_to, similar_reason, bank_checked, note)` needs an amount above zero and a date not in the future. A transfer needs `bank_checked` and either a bank reference or the manual route (payer, statement line, reason, and the similar-credit check of ARCHITECTURE §7.4). A cheque needs `bank_checked` (cleared), the drawer bank and the cheque number; its key is `CHQ:` + bank + number, kept apart from transfer references, so one cheque cannot be recorded twice and two banks' cheques with the same number do not clash. `bank_amount` is at least `amount`. `record_sm_payment` also takes `cheque_bank` and `cheque_number` (stored on `sm_payments`). `record_sm_payment` is refused on a cancelled order.
- **Decision:** payments may be recorded before delivery.
- **Decision** (4 Dec 2026): a payment is recorded only once the money has arrived (a cheque once cleared). The screen says so beside the method.
- **One reference, one use, across both kinds of customer** (**Decision**, 5 Dec 2026). `ref_key` is normalised as in ARCHITECTURE §7.4. The migration replaces `private.check_credits` with the same arguments: `shared_with` and `similar_to` stay `uuid[]` of order ids, from either `orders` or `sm_orders`; it searches `payment_credits` and `sm_payments` together, keeps the "refunded" exclusion for both (for a supermarket order: cancelled with its refund recorded), and its `orders` result gains `kind` (`distributor` / `supermarket`) with each invoice number read from the right table. Phase 1 `record_payment` and `correct_payment` call it unchanged, so a supermarket reference blocks a distributor payment and the other way round, under the same advisory locks; the live admin shows the other use by its invoice number, as today. The similar-credit check for manual credits covers `sm_payments` too. The parts of one bank credit may never add up to more than the whole credit.
- `record_sm_refund(id, expected_version, amount, refunded_on, note, money_sent_back, reason)` and `void_sm_refund(refund_id, expected_version, reason)`.
- `correct_sm_payment(payment_id, expected_version, method, received_on, amount, ref, bank_amount, cheque_bank, cheque_number, manual_payer, manual_statement_line, manual_reason, shared_with, shared_reason, similar_to, similar_reason, bank_checked, reason)` records a correction row that replaces the original's figures, with the same checks as a new payment; `void_sm_payment(payment_id, expected_version, reason)` removes one. Both keep the original and need a reason. Neither is allowed when the order's received would fall below its refunds plus the credit already moved out of it: staff void those first. `record_sm_refund` needs `money_sent_back` true, a date not in the future, and is at most the order's credit; `void_sm_refund` undoes one with a reason. Every function here takes the order's `expected_version`; a credit move takes both orders' versions.
- **Credit** (**Decision**, 4 Dec 2026): an overpaid order is complete and its extra is the account's credit. `move_sm_credit(from_order, from_version, to_order, to_version, amount, reason)` applies it to another order of the same account, at most the source order's credit and the target's amount owed; `void_sm_credit_move(move_id, from_version, to_version, reason)` undoes one. Both lock the two orders in id order.

### 6.5 Payout account and payouts

- `set_payout_account(bank, name, number, expected_version)`: the distributor only (`approved_distributor_id()`), with a sign-in **made in the last 10 minutes** (the portal asks them to sign in again with their password just before saving, keeping what they typed; **Decision**, 4 Dec 2026; password only, **Decision**, 5 Dec 2026, build review, because the portal has no Google sign-in; if the Google gate is ever opened, a Google-only distributor first sets a password, ARCHITECTURE §5.1, before saving a payout account or phone). The rule (`private.fresh_sign_in`, as built) takes the token's `session_id`, finds that `auth.sessions` row for the caller, and requires the later of its `created_at` and its newest `auth.mfa_amr_claims` entry to be within the last 10 minutes. A stale sign-in is refused with `NotAllowed` and the detail `sign_in_again`, which the new portal shows as "Sign in again to save this. What you typed is kept." The number is 10 digits. Each save writes `payout_account_history` (with the new version) and an email job ("Your payout account was changed"), raises `version`, and sets `changed_at`.
- The replaced `update_profile` applies the same fresh-session rule when the phone changes, writes the old and new phone to `distributor_events`, and queues the "phone changed" email. Until the new portal is released, the live portal shows its general "We couldn't reach Charis" message for this refusal; that short window is accepted (§13.1).
- **Trusted number** (`distributors.trusted_phone`): set by the replaced `decide_distributor` to the phone on file only when the outcome is `approved` and the column is still empty; a reopen never sets or changes it. The migration leaves it empty for distributors approved before Phase 3 (a phone could have been changed in the live portal since approval); staff confirm each one's number and set it with `trust_distributor_phone` before their first payout, and the payout screen says so. It changes only through `trust_distributor_phone(distributor_id, phone, check_method, reason, expected_version)` (**Decision**, 5 Dec 2026): admin, after checking the number another way (`check_method`: called the trusted number, in person, or by video), with a reason, an event and an email to the distributor. A portal phone change never moves it. The payout screen shows it, and the current phone when it differs.
- `record_payout(idem_key, distributor_id, lines jsonb, phone_called, phone_confirmed, account_version_paid, account_typed, paid_on, method, reference)` — recorded **after** the money is sent, as what was sent (**Decision**, 5 Dec 2026, owner: always recorded once the money has gone):
  - accepted whether or not the distributor is still approved, a trusted number is set, the number called is the trusted one, or a payout account was saved (then `account_typed` gives the account it was sent to). The payout stores `phone_number_called`, `trusted_phone_at_record` and `phone_confirmed` as they were, for the record; there is no exception queue;
  - refuses only what cannot be true: an order that is not this distributor's, a line of zero, a positive line above the order's unpaid share (`sm_share` − `sm_paid_out` − `sm_settled`, so a share is paid or settled only once), a total of zero or less, a `paid_on` in the future, neither a saved account version nor a typed account, or a key reused with a different request;
  - `lines` is `[{order_id, amount}]`: a positive amount pays a share; a negative amount is an adjustment the screen showed. The screen sends every due share chosen in full and every adjustment left ticked; an adjustment staff untick, only to record money already sent without it, is left out and stays owed (**Decision**, 5 Dec 2026, build review);
  - `account_version_paid` is the account version the screen showed; the payout copies it from `payout_account_history` and sets `account_changed_after_call` when it is no longer current;
  - locks the distributor row, the payout account row and each order in id order; writes an event and an email job.
- `correct_payout(id, expected_version, lines, paid_on, method, reference, reason)`, admin, (`lines` are the lines as they should have been: a share left out of `lines` is taken off and becomes due again, and a line of 0 is refused (the admin screen turns a share set to 0 into a share left out); a correction that would leave no share (no line above zero: no lines, every share set to 0, or adjustments only) is refused with `no_shares` and nothing changes, and the screen says beside the amounts to void the payout instead (**Decision**, owner, 5 December 2026); the corrected total must be above zero, otherwise the call is refused with `total_not_positive`) corrects a payout recorded with a mistake (amount, date, method or reference): one transaction voids it and records the corrected one with `corrects` = the original, keeping both, and emails the distributor once. **Decision** (5 Dec 2026): there is one staff role today, so an admin corrects directly; when a staff role is added, a staff correction will wait for an admin's approval. It locks the distributor row (`for share`), then every order on the original payout's lines and on the new lines (`for update`, in id order), then the payout, before the settled check, the same order as `void_payout`, `record_payout` and `settle_sm_adjustment` (distributor, then orders), so they cannot deadlock or interleave. It raises the version of every order on the original payout's lines, so a settle screen opened before the correction is stale.
- `void_payout(id, expected_version, reason, money_not_sent)` voids a whole payout recorded by mistake (**Decision**, owner, 5 December 2026; the tick, owner, 6 December 2026: Void needs a reason and the tick "{distributor name} did not receive this money". This covers money that never went out, and money that went to someone else. In both cases their shares become due again. If the money went to someone else, staff recover it outside the app. Money the distributor did receive cannot be voided; revised on 6 December 2026: money the distributor did receive is now voided with "got this money", through `void_payout_outcome` below). Staff only, version-checked (a repeat or a stale screen returns `stale`), a reason is required, `money_not_sent` (the parameter keeps its name for the live screens) must be true, meaning the distributor did not receive this money (otherwise it is refused on the field `money_not_sent`), and the `payout_voided` event is written in the same transaction. Its shares become owed again and can go in a later payout, except that a closed or unlinked distributor's (or a written-off order's) shares stay forfeited, because a forfeited order earns only what is still paid out (§5). It is refused with `settled_by_hand` when any order it covers has an active settlement (either kind) (owner, 6 December 2026). The payout stays listed as voided with its reason for staff (`admin_sm_payout_history`, which also gives `has_settlement`) and the distributor (`my_voided_payouts`), and the distributor gets the existing "Payout voided" email, now neutral (owner, 6 December 2026). The old signature stays callable for the live screens and means "did not get this money".
- `void_payout_outcome(id, expected_version, reason, outcome)` (**Decision**, owner, 6 December 2026: "Void, then choose"; this replaces the single tick on the screen). Staff only, version-checked, a reason required, and `outcome` must be `not_received` or `received` (otherwise refused on the field `outcome`). It locks the distributor (`for share`), then the payout's orders (`for update`, in id order), then the payout, and is refused with `settled_by_hand` while any of its orders has an active settlement. `not_received` is `void_payout` above: the shares become due again and the neutral "Payout voided" email is sent. `received` ("{name} got this money; the record was wrong") voids the payout and, in the same transaction, settles each line's amount outside the site (`kind` from the line's sign, `payout_id` set, the note "Settled outside the site: payout voided, they kept the money." and the reason), so the amount owed does not change; it writes the `payout_voided` event with `kept_money`, a `share_settled` or `adjustment_settled` event for each line, and sends no email.
- `settle_sm_order(id, expected_version, note)`, admin (**Decision**, owner, 6 December 2026: "Settled outside the site", for any share): marks the whole current amount owed on an order settled outside the site, for example paid another way, or waived. A due share (owed above 0) is stored as `share`, a held adjustment (owed below 0) as `adjustment`; nothing owed (pending, paid out, forfeited, nothing) is refused with `nothing_to_settle`. It needs a note, checks the order's version, takes the distributor row `for share` then the order `for update`, inserts the settlement, raises the order's version and writes a `share_settled` or `adjustment_settled` event in the same transaction. The order then owes nothing, so it never shows as "Due to you" and leaves the payout screen, the Due and Adjustments figures and the home tile. No email. The note is staff only; the distributor sees the amount (`my_sm_shares.settled_outside_kobo` and `settled_kobo`, and `my_settlements`). `settle_sm_adjustment(id, expected_version, note)` stays callable for the live screens: the same, for a held adjustment only (`nothing_held` otherwise).
- `undo_sm_settlement(settlement_id, expected_version, reason)`, admin (**Decision**, owner, 6 December 2026): undoes one active settlement with a reason. It takes the distributor `for share`, then the order `for update` (the order's version is checked), then the settlement row, sets `undone_at`, `undone_by` and `undo_reason` (the row is never deleted), raises the order's version and writes a `settlement_undone` event. The amount owed goes back to what it would be without that settlement. No email. It is refused with `undo_later_first` when the order would then show more than its share as owed (another settlement made later still holds it down; undo that one first), and with `forfeited` if it would make a forfeited order or a closed distributor's share owed. That second case cannot happen: closing and unlinking mark every share of that distributor forfeited, writing off marks the order, and a forfeited order earns only min(share, paid out + settled), so it is never owed above 0; `records_edit.test.sql` proves it for a write-off, an unlink and a close.
- **The settled lock** (`private.sm_refuse_if_settled`, active settlements only): while an order has a settlement not undone, these are refused with `settled_by_hand`: `void_payout`, `void_payout_outcome` and `correct_payout` of any payout covering the order, `void_sm_return` on it, and (new) `cancel_sm_order` and `set_sm_delivery_charge` on it, which already refuse once a payout covers the order. Undoing the settlement removes the lock. Every other path is already refused or leaves the amount owed unchanged (the paths table in the description of the pull request that made this change, re-checked against the new formula, with a pgTAP test for each row that changed); a later return holds only its own new shortfall, which can be settled too.
- **A payout account typed in the portal survives a password reset** (**Decision**, owner, 5 December 2026; **1 hour, on this device**, owner, 6 December 2026). As the distributor types, the portal keeps the unsent bank, account name, number and whether the "sign in again" step was open in that device's local storage under `charis-payout-draft:{email}`, never in a server table, so an ended session, a sign-out in another tab or a reset does not lose them. `savedAt` is set once, when typing starts, and later writes keep it, so the copy lasts at most 1 hour from the first keystroke. The step's "Forgot it? Email me a reset link" sends the reset email without leaving the page (the reset page is for signed-out people only, so the old link sent a signed-in distributor to the dashboard and lost what they typed). After the new password is saved, the portal opens Profile when the signed-in person's own email has a kept copy, and Profile fills the form from it. The copy is removed on Save, Go back and sign-out, and after 1 hour.
- `record_payout_check(period_from, period_to, matched, note)`, admin, records the weekly check that each bank debit to a distributor matches a recorded payout. A debit with no payout is recorded as a payout through the payout screen, or noted and followed up by hand.

## 7. Access

| Object | Signed out | Distributor | Admin |
|---|---|---|---|
| `sm_*` tables, `variant_sm_prices`, `payout_lines`, `distributor_payouts`, `payout_account_history` | — | — | read (through `admin_*` views), change only through functions |
| `payout_accounts` | — | own row through `my_payout_account` | read |
| `my_sm_shares` | — | rows where `distributor_id = approved_distributor_id()`; payout references only of payouts not voided | — |
| `my_sm_branches` | — | own linked branches, including ones with no orders: business name, branch name, town, state, order count | — |
| `my_payouts`, `my_payout_lines` | — | own, payouts not voided (`my_payouts` also gives the `method`) | — |
| `my_voided_payouts` | — | own payouts voided with `void_payout`, with the reason (the original of a correction is left out; its correction is in `my_payouts`; a payout voided as "got this money" is left out while all of its settlements are active, since the distributor kept that money, and is listed, with `part_settled`, once any of them is undone); `settled_kobo`, how much of the payout is still settled outside the site (its share settlements still active, between ₦0 and the payout total) (owner, 6 December 2026), so the portal shows a part-settled void plainly instead of striking it through; the account's last four digits only for a bank transfer | — |
| `my_settlements` | — | own active settlements: `id`, `order_id`, `invoice_number`, `branch_name`, `amount_kobo` (+ a share settled, − an adjustment settled), `settled_at`, `payout_paid_on` (the date of the payout voided as "got this money"); never the note | — |
| `sm_adjustment_settlements` | — | — (the share shows `settled_kobo` (adjustments) and `settled_outside_kobo` (shares) in `my_sm_shares`, active settlements only) | read |
| `admin_sm_orders`, `admin_sm_accounts`, `admin_sm_owed`, `admin_sm_payouts`, `admin_sm_totals`, `admin_sm_queue_counts`, `admin_sm_restore_candidates`, `admin_sm_outlet_choices` (shops that are not already a branch, for Add branch, (owner, 6 December 2026)), and the functions `admin_sm_statement` and `admin_sm_forfeit_preview` | no rows | no rows | read |

- **What a distributor sees of an order** (**Decision**, PRD AC-37.3): `my_sm_shares` returns invoice number, account name, branch name, town and state, delivery status and date, payment status word, current invoice total, margin, their delivery part, share, share status and the payout it was in. Never the supermarket's contacts, payment references, internal notes, the other price, or earlier invoice versions. An adjustment shows the **distributor reason** of the invoice version that caused it: short deliveries and returns take a separate `distributor_reason` field, labelled "Shown to the distributor if this reduces their share", apart from the staff-only reason.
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
| `create_sm_order(idem_key, account_id, outlet_id, lines[], delivery_charge, distributor_part, shown_prices, shown_distributor, shown_branch_version, lpo_number default null)` | admin | §6.1, §6.2; copies prices, an approved distributor and snapshots, and the optional LPO number (owner, 6 December 2026); invoice v1. Answers `changed` and makes nothing when a supermarket or distributor price, the branch's distributor or the branch version differs from what the screen showed, so staff confirm again; refuses a size with no ordering unit or pack size (owner, 6 December 2026) | FR-32 |
| `change_sm_order(id, expected_version, lines[], reason)` | admin | before delivery and before any payment; new invoice version | AC-32.3 |
| `issue_sm_invoice_copy(id, expected_version, reason)` | admin | same lines, new version | AC-34.1, AC-34.4 |
| `set_sm_lpo_number(id, expected_version, lpo_number)` | admin | §6.1; not on a cancelled or written-off order; the same value changes nothing | AC-32.7 |
| `set_sm_delivery_charge(id, expected_version, charge, part, reason, distributor_reason)` | admin | §6.2 | AC-32.6 |
| `set_sm_delivery_date(id, expected_version, date, reason)` | admin | → `scheduled`; a correction needs a reason | FR-33 |
| `mark_sm_delivered(id, expected_version, delivered_on, received_by, quantities[], reason, distributor_reason)` | admin | → `delivered`; new version if any is lower (the staff reason is then required, and the distributor reason too when the order has a distributor, (owner, 6 December 2026)) | AC-33.2 |
| `undo_sm_delivery(id, expected_version, reason)` | admin | §6.1 | AC-33.3 |
| `record_sm_return(id, expected_version, line_no, qty, reason, distributor_reason)`, `void_sm_return(return_id, expected_version, reason)` | admin | new invoice version each; the distributor reason is required only when the order has a distributor (owner, 6 December 2026) | AC-33.4 |
| `cancel_sm_order(id, expected_version, reason, refund_on, refund_note, money_sent_back)` | admin | §6.1; before delivery; a ₦0 version; refunds what was received | AC-32.5 |
| `write_off_sm_order`, `undo_sm_write_off` `(id, expected_version, reason)` | admin | §6.1 | AC-33.6 |
| `record_sm_payment(...)` (arguments in §6.4) | admin | §6.4 | FR-35 |
| `correct_sm_payment`, `void_sm_payment`, `record_sm_refund`, `void_sm_refund`, `move_sm_credit`, `void_sm_credit_move` (arguments in §6.4) | admin | §6.4 | FR-35 |
| `set_payout_account(bank, name, number, expected_version)` | distributor | §6.5 | AC-38.2 |
| `trust_distributor_phone(distributor_id, phone, check_method, reason, expected_version)` | admin | §6.5 | AC-36.6 |
| `restore_forfeited_shares(distributor_id, close_event_id, parts, reason, shown_orders)`, `restore_unlinked_shares(outlet_id, unlink_event_id, reason)` | admin | §6.3 | AC-36.6 |
| `record_payout(...)`, `correct_payout(...)`, `void_payout(id, expected_version, reason, money_not_sent)`, `void_payout_outcome(id, expected_version, reason, outcome)`, `settle_sm_adjustment(id, expected_version, note)`, `settle_sm_order(id, expected_version, note)`, `undo_sm_settlement(settlement_id, expected_version, reason)`, `record_payout_check(...)` (arguments in §6.5) | admin | §6.5 | FR-36 |
| `public.can_read_sm_invoice(id)`, `public.can_make_sm_invoice_pdf(id)` | authenticated (admin check inside) | download check: admins only, current version only, allowed bank account when something is owed; Retry check | FR-34 |
| `public.can_read_sm_receipt(order_id)` | authenticated (admin check inside) | the receipt check of §6.1; also the order list's `receipt_ok` | AC-34.6 |
| `public.sm_receipt_for_pdf(order_id)` | service role (`invoice-pdf`) | the receipt data of §6.1, or null | AC-34.6 |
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

- `create_sm_order` and `record_payout` take an idempotency key, saved with the request in `localStorage` as in ARCHITECTURE §4.4: same key and request returns the original; same key and different request is refused. The screen keeps a SHA-256 digest of each exact request with its key, never the request text, and keeps as many keys as are outstanding (no limit). A key is dropped once any reply to its request is read back, and kept while the reply was lost; the payout key covers every field sent (owner, 6 December 2026).
- Every other function sends the `version` the screen showed (a credit move, both orders' versions; a payout void, the payout's). A stale call changes nothing and returns the current state ("Changed by … at …"). `record_payout` is the exception: it records money already sent (§6.5).
- **Lock order:** caller's `admins` row → bank lock and settings (when issuing an invoice with something owed) → distributor row (payouts and closing) → account → branch (outlet) row → order (two orders: sorted by id) → payment reference advisory locks (sorted) → payout account → orders in a payout (sorted by id).
- `record_payout` and any order change that moves a share (`change_sm_order`, `cancel_sm_order`, `mark_sm_delivered`, `record_sm_return`, `void_sm_return`, payments, refunds, credit moves, `set_sm_delivery_charge`) lock the order, so a payout uses the share as it stands after the change, or the change waits for the payout.
- `close_distributor` locks the distributor row, then that distributor's orders in id order, before forfeiting. `record_payout`, `create_sm_order`, `set_branch_distributor` and `restore_forfeited_shares` take the distributor row first (`for share`, or `for update` to forfeit or restore), so none of them can interleave with a close.
- `set_payout_account` and `record_payout` both lock the payout account row. A payout recorded after the account changed is kept, with the account version that was actually paid and `account_changed_after_call` set (§6.5).

## 11. Notifications

Through `notification_jobs` and `send-notifications` (ARCHITECTURE §9). Phase 1's rules key distributor emails on (`distributor_id`, `order_id`), and treat a job with no order as an approval email. Phase 3's emails have no Phase 1 order, so the migration changes them:

- `notification_jobs` gains `payout_id` (nullable) and `about` (`order`, `review`, `payout`, `payout_account`, `phone`, `phone_trusted`, and (owner, 6 December 2026) `branch`, `share_due`). Existing rows are set from `order_id`; the replaced `stamp_email` sets `about` on new rows the same way when the inserting function leaves it null, so unchanged Phase 1 functions keep working.
- `replace_older_emails` replaces only jobs with the same `distributor_id`, `about` and `order_id`/`payout_id`, so a payout-account email never cancels a payout or approval email.
- `job_still_true`: its "a newer job exists" check is keyed on the same (`distributor_id`, `about`, `order_id`/`payout_id`); new branches: `payout` — the payout is not voided (for "recorded") or is voided (for "voided"); `payout_account`, `phone` and `phone_trusted` — the job is the latest unsent one of its kind for that distributor; `branch` (owner, 6 December 2026): that branch is still linked to that approved distributor; `share_due` (owner, 6 December 2026): the distributor is approved and the net (due less adjustments still owed back) is exactly the saved `payload.due_kobo` (ARCHITECTURE §9).
- The replaced `resend_notification` copies `payout_id` and `about`, so a resent payout email is still decided by its payout.

| Event | To | Content |
|---|---|---|
| Payout recorded | distributor | amount, date and the method used: "by bank transfer to the account ending 6789", "in cash" or "by cheque" (**Decision**, owner, 5 December 2026: the last four digits only for a bank transfer), link to the portal; never the full number (**Decision**, 4 Dec 2026) |
| Payout corrected (**Decision**, 5 Dec 2026, build review) | distributor | that Charis corrected a payout: the corrected amount, date and method, worded as above |
| Payout voided | distributor | neutral (**Decision**, owner, 6 December 2026): "Charis withdrew the payout of ₦X {method words}, dated {date}. See Payouts in your account for the reason." Sent for every void (a choice of this document, below) |
| Payout account changed | distributor | when it changed, "If this wasn't you, contact Charis now", no account details. Only the latest unsent one is sent; when it replaced an unsent one it says "changed more than once" |
| Phone changed | distributor (to the email on file) | when it changed, the same warning, no numbers |
| Trusted phone changed by staff | distributor | that Charis will now call a new number, the last two digits only, "If this wasn't you, contact Charis now" |
| Supermarket branch linked (owner, 6 December 2026) | distributor | `branch_linked`: which branch is linked, that its orders and their shares show under My supermarkets, and every branch linked now when there is more than one; no bank details (ARCHITECTURE §9) |
| Money due (owner, 6 December 2026) | distributor | `share_due`: the invoice paid in full when the net rose because that order became due (otherwise, and for every fall, only the next sentence), the net due (the shares due less adjustments still owed back), how Charis pays (into the payout account, after phoning to confirm it), "add your payout account" when none is saved. Checked for the distributor at commit when any of their orders changes (due or adjusted), a payout is recorded or voided, or a settlement is made or undone; queued when there is no share_due email since the latest standing payout or standing settlement made on its own (not by a void), or the net differs from it, so a fall still above ₦0 is told as well as a rise; none when the net is ₦0 or less; sent only while the net is exactly that amount (ARCHITECTURE §9) |

"Contact Charis now" in these emails carries the contact phone and email from the settings (owner, 6 December 2026; ARCHITECTURE §9).

Supermarkets receive nothing (**Decision**, 5 Dec 2026: staff send the invoice PDF themselves).

No email is sent about forfeited shares (**Decision**, owner, 5 December 2026): closing a distributor sends only the Phase 1 "account closed" email, and unlinking a branch or writing an order off sends nothing. `owner_fixes.test.sql` checks that none is queued.

**Admin queues** (`admin_sm_queue_counts`, a new view beside the unchanged `admin_queue_counts`, shown on the admin home as tiles with the count and the age of the oldest item). This is the one list; DESIGN §2 and PRD AC-35.3 refer to it:

| Queue | Tile | Leaves when |
|---|---|---|
| `sm_pdf` | Supermarket invoices not ready (after 5 minutes; tile and list both read `admin_sm_late_pdfs`, owner, 6 December 2026) | the PDF is made (Retry) |
| `sm_new_version` | Supermarket invoices needing a new version (money received changed, or the bank account changed while money is owed, owner, 6 December 2026) | an updated copy is issued: for a money change, one that shows what has been received; for a bank change, one with the account in force (its reason notes that the supermarket was phoned that the old details are void) (owner, 6 December 2026) |
| `sm_late_delivery` | Supermarket delivery date passed | delivered, re-dated or cancelled |
| `sm_credit` | Charis holds supermarket credit | refunded or applied |
| `payout_changed` | Payout details changed | the next payout |
| `trusted_phone_missing` | No trusted number (shares due) | an admin trusts a number |
| `payout_check_overdue` | Payout check overdue | a check recorded in the last 7 days (shown only once a payout exists) |

The daily check in ARCHITECTURE §11.1 adds these tiles. Once a week the admin compares the bank statement with the recorded payouts and records it with `record_payout_check`. Before sending any payout, staff look at the bank statement for a debit to that distributor since the last recorded payout; the payout screen shows "Last recorded payout to Ade Foods Ventures: 3 Dec, ₦24,000".


## 12. Tests

- **pgTAP, access:** every new table, view and function × signed out, signed in with no role, pending, declined, approved (linked and not), another distributor, closed, admin, admin without `aal2`. A distributor sees only their own shares, branches (including a linked branch with no orders) and payouts and none of the hidden columns (§7); nobody but an admin reads supermarket prices.
- **pgTAP, money:** the worked example in PRD §6.6 (₦240,000 → ₦192,000, share ₦37,000 → ₦29,000); delivery part above the charge or the margin refused, equal accepted; a short delivery pushing the margin below the part floors the share at 0; no-distributor orders have no share; a supermarket price at or below the distributor price, and a null distributor price, give no margin on that line; a ₦0 invoice is `paid` with share 0.
- **pgTAP, boundaries:** received of invoice total − 1 kobo (`part_paid`, `pending`), exactly the total (`paid`, `due`) and + 1 kobo (`overpaid`, `due`, credit 1 kobo); delivery date yesterday refused and today allowed, at 23:30 and 00:30 Lagos time; "this week" is today to today + 6; `delivered_on` tomorrow or before entry refused; quantity 0 and 1.5 refused, delivered 0 accepted and above ordered refused; payment dated tomorrow refused; a stale version refused; "days since" is 0 on the delivery day.
- **pgTAP, cycle:** every function × every status; `change_sm_order` refused after a payment or after delivery; cancel refused after delivery, refunds what was received, and is refused while applied credit is not undone; a cancelled order takes no payment and offers its ₦0 version; returns above delivered refused; payment before delivery makes the share due; a return after a payout gives `adjusted`, included in the next payout; voiding that return makes it payable again; undo delivery refused after a return or a payout; a wrong delivery date corrected with a reason; a short delivery or return with the bank account not ready refused when money is owed and accepted when nothing is owed.
- **pgTAP, payments:** a reference used on a distributor order then a supermarket order refused without `shared_with`, and the other way round (through Phase 1 `record_payment`); a cheque recorded twice at the same bank refused, at another bank accepted; a transfer without `bank_checked`, or a manual one without payer, statement line or reason, refused; `bank_amount` below `amount` refused; a payment void refused while its credit was moved or refunded; credit moved within an account, refused across accounts and above the credit; refund at the credit accepted, at + 1 kobo refused; a write-off refused before delivery or with nothing owed, blocks every money change, and its undo restores them.
- **pgTAP, distributors:** an order for a branch whose distributor is closed has no distributor; closing a distributor with one paid-out, one due and one pending order gives statuses `paid_out`, `forfeited`, `forfeited`; reopening leaves them forfeited until `restore_forfeited_shares`; unlinking forfeits the old distributor's unpaid shares on the branch and `restore_unlinked_shares` restores them; saving the same distributor changes nothing; `remove_sm_branch` refused while a share is unpaid; a close refused when `shown_forfeit_kobo` no longer matches; Phase 2's six-argument close still works; `delete_draft_outlet` refuses an outlet that is a branch; `set_branch_distributor` leaves `outlets.distributor_id` unchanged.
- **pgTAP, payouts:** recorded for a closed distributor, with another number called, and with no saved account (the typed account stored); refused: another distributor's order, a line of zero, a line above the unpaid share (so a share is never paid twice), `paid_on` tomorrow, the same key with a different request; `correct_payout` keeps the original and the corrected payout, and the shares follow the corrected one; `void_payout` refused without `money_not_sent` or a reason, and done with both (owner, 6 December 2026); the account changed after the call is recorded with `account_changed_after_call`; `trust_distributor_phone` moves the trusted number and queues its email.
- **pgTAP, statement:** the statement's closing balance equals the sum of `sm_balance` over the account's orders.
- **Not yet tested (follow-up):** exact counts and oldest ages of `admin_sm_queue_counts` for each tile (today pgTAP checks only that a non-admin reads none, and that recording a payout check succeeds); `record_payout_check` clearing the overdue tile; a `record_payout` or `correct_payout` whose total is zero or less (`total_not_positive`, the original payout left in place); a payout recorded for a distributor with no trusted number; `decide_distributor` setting the trusted number on a new approval; the fresh sign-in boundary for a phone change in `update_profile` (AC-38.2); 11-digit or lettered payout account numbers; a statement fixture compared row by row with a hand-worked table of running balances; a resent payout email decided by its payout; a Phase 1 job inserted without `about` getting it; a payout-account change not cancelling a pending payout email; the digits shown in the payout corrected, payout voided and phone changed emails.
- **pgTAP, emails:** the payout recorded email shows the last four digits of the account only; the trusted-phone email shows the last two digits only; the payout-account change email carries no account details.
- **pgTAP, profile:** `set_payout_account` accepted with a sign-in 9 minutes 59 seconds old and refused at 10 minutes 1 second; a 9-digit account number refused.
- **Repeats:** `create_sm_order` and `record_payout` twice with one key and the same request give one record; with one value changed, refused.
- **Playwright, admin (headless):** new account (both billing modes, duplicate warning), add branches, link a distributor, enter an order, change it, set and correct the date, deliver short, record a part-payment and the rest, see the share become due, record a return, an overpayment and its credit applied to the next order, write off a debt and undo it, cancel a prepaid order with its refund, close a distributor with the forfeit preview then reopen and restore, trust a new phone, pay the distributor, correct a payout, record the payout check, statement totals, Who owes us. Order page and payment at 375 px.
- **Owner follow-ups of 5 and 6 December 2026:** `owner_fixes.test.sql` (the payout email per method and the neutral void email, void only with the tick and a reason and its audit, visibility, shares due again or still forfeited, a voided payout carrying an adjustment holds it again, no correction without a share, no forfeit email, Settled by hand and every path it blocks, a later return holding only its new shortfall), `e2e/admin/owner-fixes.spec.ts` (the correction pointing to Void, Void with a reason, Settled by hand, the distributor's view of both), `e2e/portal/payout-account.spec.ts` (a typed payout account kept through a password reset and through an ended session, and cleared once saved or abandoned) and `tests/shared/storage.test.ts` (the kept copy's owner, its 1-hour life and that later typing does not extend it).
- **Records edit (owner, 6 December 2026):** `records_edit.test.sql` (settle a due share and a held adjustment, undo, the lock and its removal, settle then undo then void, "got this money" void and undo of its settlements, the undo refused when it would show more than the share, the forfeit rule after a write-off, an unlink and a close, cancel and delivery charge refused while settled, no state showing more due than the payout cap, no email for a settlement, an undo or a "got this money" void), `e2e/admin/records-edit.spec.ts` (settle outside the site and undo on the order page, "got this money" void, the portal words, at desktop and 375 px), `e2e/admin/owner-fixes.spec.ts` (the Void choice).
- **Playwright, portal (headless):** My supermarkets hidden for an unlinked distributor and shown for a linked branch with no orders; totals and statuses; adjustment with its distributor reason; the no-payout-account prompt; payout list; payout account save after signing in again.
- **Full cycle (headless):** PRD §13 end to end, the admin entering and the portal checking.
- **PDF:** the supermarket invoice's version, first and current issue dates, the version it replaces and what changed, the branch ("Deliver to" or "Delivered to" as at the copy's issue date), the paid line (owner, 6 December 2026), bank account when something is due, "Paid" when nothing is, the cancelled text, and no delivery charge; a request with no `kind` still renders a distributor invoice.

## 13. Build and release order

| Step | What |
|---|---|
| 1 | Migration, grants, money functions and pgTAP (local) |
| 2 | `invoice-pdf` supermarket kind and the six emails (built in SQL) |
| 3 | Admin: prices column, accounts and branches, orders and delivery, payments, Who owes us (with Playwright) |
| 4 | Portal: payout account, My supermarkets, payouts; admin payouts and the distributor tab |
| 5 | Full cycle test (PRD §13) on the local stack |
| 6 | After Phase 1 is live and Phase 2's outlets are in production: release as in §13.1. Staff set supermarket prices, create accounts from existing outlets and link distributors before entering orders |

Phase 3 needs Phase 1's production database and Phase 2's `outlets`, so it goes live after both. It can be built locally at any time after Phase 2's migration exists.

### 13.1 Production release

Follows "Releases after launch" in ARCHITECTURE §11.1.

- **Compatibility.** The replaced objects (§2) keep their names, arguments and results, so the live apps keep working while the database is ahead of them: `check_credits` refuses more reuse, never less; `notification_jobs` only gains nullable columns; `update_profile` adds a check only when the phone changes (until the new portal is out, the live portal shows its general "We couldn't reach Charis" message for it; accepted, §6.5); `delete_draft_outlet` and `close_distributor` (Phase 2's exact arguments) only refuse or record more; `decide_distributor`, `stamp_email` and `resend_notification` only set or copy new columns; `admin_queue_counts` is unchanged, so the live admin's strict queue list keeps parsing. `invoice-pdf` treats a request without `kind` as a distributor invoice and is deployed first.
- **Order.** Confirm last night's backup → build a local database from the live migration set and run pgTAP → deploy `invoice-pdf` (it accepts requests with and without `kind`) → `supabase db push` → Retry any unsent jobs → release the admin, then the portal (`release` fast-forward). `send-notifications` is unchanged. Between `supabase db push` and the admin release, staff do not close distributors, because the live admin's close has no forfeit preview.
- **Success signal.** In CI, the whole Phase 1 and Phase 2 pgTAP suite passes against the final migration set; after the push, staff resend one old email and record one test-free read (open an existing distributor order and its invoice) in production; `/version.json` on both apps; `check:auth` updated for the new grants and passing; an anonymous call to a new function refused; one supermarket invoice PDF generated on the hosted proof stack; on that stack, each of the six new emails sent through `send-notifications` to a test address and received.
- **Way back.** Redeploy the previous functions and roll the Workers back; repair the database with a forward migration. Nothing in `sm_*` or the payout tables is dropped. While `invoice-pdf` is rolled back, supermarket PDFs wait in `sm_pdf` and are retried after it is redeployed.
- **Restore from backup** (adds to ARCHITECTURE §8): supermarket PDFs are not in the backup; re-make each current one with `issue_sm_invoice_copy`. Also move `private.sm_account_ref_seq` forward, and before reopening, check every distributor payout since the backup against the bank statement, re-entering any payout that was sent, so a distributor is not paid twice. Before any supermarket work or payout after a restore, re-enter every supermarket order, delivery, return, payment, refund and write-off made since the backup, from the invoices sent, the delivery notes and the bank statement, and check each account's balance against them.

## 14. Additions to the main architecture

When Phase 3 is built, these go into `docs/ARCHITECTURE.md` in the same pull request. **Applied** in `docs/ARCHITECTURE.md` v18, `CLAUDE.md` and `docs/DESIGN.md` with the owner's approval of 5 December 2026.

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
| §7 Removing personal data | Also replace a removed distributor's `payout_accounts` and `payout_account_history` fields and `trusted_phone`, and the `phone_number_called` and `trusted_phone_at_record` numbers on `distributor_payouts` (owner, 6 December 2026); keep `distributor_payouts.account_snapshot` (a business record of money sent) with the number cut to its last four digits, for that person's rows only. Supermarket contacts (`sm_accounts` contact name, phone, email, and the account snapshots on orders) are replaced the same way when a supermarket asks; invoices keep the business name |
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
| A wrong price: orders are never re-priced (revised 5 Dec 2026) | §6.1 |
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
| Distributors never owe Charis; a return after a payout comes off the next payout, else settled by hand (revised 5 Dec 2026) | §5 |
| The money and access rules first written as Proposed are confirmed | PRD §12 |
| A branch unlinked by mistake can have its forfeited shares restored, like a mistaken close ("A") | §6.3 |
| Restoring after a mistaken close also gives the distributor to unpaid orders entered for their branches during the closure | §6.3 |
| A payout already sent is always recorded (closed distributor, no trusted number, another number, no saved account); no exception queue; mistakes corrected with a reason (revised 5 Dec 2026) | §6.5 |
| No moving, re-pricing or reopening orders; no adding goods after money is recorded; no cancelling after delivery | §6.1 |
| Orders given back by a restore carry the distributor's part that staff type for each order, with no default (changed by the owner, 6 December 2026; it was half the delivery charge, filled in for staff to confirm or change) | §6.3 |
| The Phase 1 two-step confirmation is extended to the Phase 3 money actions (DESIGN §1) | DESIGN §1 |

Decided by the owner on 5 December 2026, on the build review of PR #27 (PRD §11):

| Decision | Where |
|---|---|
| After a short delivery or return, the distributor's part counts only up to the new margin; the share is ₦0, "limited to your margin" | §5, PRD §6.6 |
| Mark delivered is allowed straight from Invoiced and sets the delivery date to the day delivered | §6.1, PRD §6.1 |
| Adjustments are ticked on the payout screen; staff untick one only to record money already sent without it, and it stays owed | §6.5, PRD §6.7, DESIGN §2.6 |
| The builder's choices listed in PRD §11 (payout methods, the payout corrected email, tile names, screen-only phone tick, password re-sign-in, payouts never clawed back, only fully paid shares offered, the pinned account, cancel and line-change guards, the typed amount kept with a warning after a stale refusal, typed-account flag, zero-line correction, an unticked adjustment not recovered without a later payout, "Another bank", one use per cheque) are accepted | PRD §11 |

Decided by the owner on 5 December 2026, follow-ups to the Phase 3 build:

| Decision | Where |
|---|---|
| A payout email names the method actually used (bank transfer, cash or cheque); the last four digits of the account only for a bank transfer, also in the corrected and voided emails | §11 |
| A payout account the distributor is typing survives a password reset: never on the server before Save, cleared once saved or abandoned | §6.5 |
| Staff void a whole payout with a reason; it stays visible as voided with its reason; its shares become due again; a closed or unlinked distributor's shares stay forfeited | §6.5, §7 |
| A payout correction that would leave no share is refused on screen and in the database; the message tells staff to void the payout instead | §6.5 |
| No email about forfeited shares when a distributor is closed or unlinked, or an order is written off | §11 |
| A held return adjustment can be marked "Settled by hand" by staff with a note; it is then no longer owed; the note is staff only and the distributor sees it as settled | §4.3, §5, §6.5 |

Decided by the owner on 6 December 2026, answering the review of PR #39:

| Decision | Where |
|---|---|
| A payout is voided only with a reason and the tick (revised below, round 2) | §6.5 |
| (Revised below, 6 December 2026: settlements can now be undone, and the lock lasts only while a settlement is active.) "Settled by hand" cannot be undone; an order with a settlement can never be made owed again: voiding or correcting a payout covering it, and voiding one of its returns, are refused with a plain message beside the action; the settle panel says "This cannot be undone." | §6.5, DESIGN §2.3, §2.6 |
| The typed payout account is saved as it is typed, on the device, for at most 1 hour from when typing started, and cleared on Save, Go back and sign-out | §6.5 |
| The payout voided email is neutral: "Charis withdrew the payout of ₦X {method}, dated {date}. See Payouts in your account for the reason." | §11 |

Decided by the owner on 6 December 2026, answering review round 2 of PR #39:

| Decision | Where |
|---|---|
| Void needs a reason and the tick "{distributor name} did not receive this money". This covers money that never went out, and money that went to someone else. In both cases their shares become due again. If the money went to someone else, staff recover it outside the app. Money the distributor did receive cannot be voided (revised below: the tick is replaced by a choice) | §6.5 |

Decided by the owner on 6 December 2026, in the lead's session: "make sure no time the records show to the distributor we owe them when we dont.. we need to be able to edit records when we need to." These revise the two tables above where they differ.

| Decision | Where |
|---|---|
| **Void, then choose.** Voiding a payout record needs a reason, and staff choose what happens to its shares: "{name} did not get this money": the shares become due again (today's behaviour with the tick); or "{name} got this money; the record was wrong": the payout record is removed, and its shares stay settled, so the distributor never sees them as owed. This choice replaces the single tick | §6.5 |
| **Settled outside the site, with undo.** Staff can mark any share "Settled outside the site" with a note, for example paid another way, or waived; this covers a due share as well as a held negative adjustment (the earlier "Settled by hand"). A settled share never shows as "Due to you", and it drops out of payouts and the admin due tiles | §4.3, §5, §6.5 |
| Staff can undo any settlement with a reason. Undoing it removes the lock that settlements put on voiding or correcting a payout and voiding a return. Every change is kept in the history (audit events), and settlement rows are never deleted: they carry an undo marker | §4.3, §6.5 |

Decided by the owner on 6 December 2026, on the supermarket's documents: "we will provide what ever number is needed for the supermearket", "no delivery note", "we can have a reciept...", "TIN, we will input that when needed. our ADMIN can save that to the system if we have one." and "Charis's TIN only" (§4.2, §6.1, §8; PRD §11).

Choices made for those documents (6 December 2026), which the owner can change:

- **The receipt is made on request, not stored.** Invoice PDFs are stored because a sent invoice must stay exactly as sent while money is owed against it; a receipt only restates payments already recorded, and it is refused the moment those records stop showing "paid in full". Making it on request avoids a second stored file, fingerprint, remake path and out-of-date rule.
- **The receipt prints the TIN saved now; an invoice prints the TIN saved when its version was issued.** A receipt is a new document each time; an invoice version is a snapshot.
- **A TIN change does not make copies out of date**, matching the other seller details (legal name, RC number, address, contact), which are copied when the order is entered and never mark copies out of date. Only the bank account and the money received do, and now the LPO number, because the supermarket matches the invoice to its own order by it.
- **No receipt for an overpaid order, or one with a refund or credit moved out**, to keep the receipt's payments adding up to the invoice total (keep it simple).
- **The LPO number is "LPO number" on the PDFs** (the admin field says "Supermarket's order number (LPO)"), and "TIN: …" sits under the RC number in the seller's block.

Choices made in this document for the records edit (6 December 2026), which the owner can change:

- **One formula.** Owed = earned − paid out − settled, with earned (for a forfeited or not fully paid order) capped at paid out + settled, so a settlement counts like money paid. The `record_payout` cap is share − paid out − settled. The database still accepts a payout of a share that is not yet due (decided 5 December 2026), so the cap is the unpaid, unsettled share rather than the amount due; the screen offers only due shares.
- **A settlement takes the whole current amount owed**, positive or negative, never a typed amount. It is stored as `amount_kobo` above zero with a `kind` column (`share` or `adjustment`), so the rows from before the change keep their meaning without being rewritten, and the live admin, which reads `amount_kobo`, still shows a positive amount.
- **The lock covers both kinds of void.** A payout with any order holding an active settlement cannot be voided either way, or corrected, until the settlement is undone; the same lock now also refuses cancelling a settled order and changing its delivery charge (as a payout already does), so a settled share never turns into an adjustment.
- **An undo is refused** (`undo_later_first`) when it would show more than the share as owed; staff undo the later settlement first.
- **"Got this money" sends no email**, because nothing changes for the distributor except the record. A settlement and an undo send no email.
- **The portal after a "got this money" void.** The payout leaves Payouts and "Paid to you", and is not listed as withdrawn while all its settlements are active (see the partial undo below). Payouts gains a "Settled outside the site" list (`my_settlements`, giving the date of the payout it was recorded as), My supermarkets says "Also ₦X settled outside the site" under Paid to you, and the order says "Settled outside the site: ₦X". If every settlement from that void is undone, the payout reads as an ordinary voided payout with its reason.
- **New names, old ones kept.** `void_payout_outcome`, `settle_sm_order`, `undo_sm_settlement` and the view `my_settlements` are new; `void_payout` and `settle_sm_adjustment` keep their signatures and behaviour; `my_sm_shares.settled_kobo` keeps its meaning (adjustments settled, now active only), and `settled_outside_kobo` is added at the end, as are `admin_sm_orders.settled_kobo` (signed) and `admin_sm_payout_history.kept_money`. The refusal code `settled_by_hand` is kept.
- **Event names.** `share_settled`, `adjustment_settled` (as before), `settlement_undone`, and `payout_voided` with `kept_money`.
- **Forfeit figures count settlements.** The close preview (`admin_sm_forfeit_preview`, `sm_unpaid_forfeitable`), the unlink figure in `set_branch_distributor` and on the admin branch screen, and the forfeited amounts in `admin_sm_unlinks` and `admin_sm_closes` use share − paid out − settled (active settlements, floor 0), so a settled share is never shown or recorded as unpaid or forfeited.
- **`kept_money` counts active settlements only.** After every settlement from a "got this money" void is undone, staff see an ordinary "Voided" payout. When only some are undone, staff see "Voided: they kept part of it" (`kept_part_undone`).
- **A partial undo shows the payout to the distributor.** Once any settlement from a "got this money" void is undone, the payout is listed in `my_voided_payouts` with its reason, so the distributor sees why a share is due again; `part_settled` adds "₦X of this is still settled outside the site (listed above), so only the rest is shown again under My supermarkets.", where ₦X is `settled_kobo` (the share settlements still active, between ₦0 and the payout total), or "Part of this payout is still settled outside the site (listed above), so only the rest is shown again under My supermarkets." when that is ₦0 (owner, 6 December 2026). The lines still settled stay under "Settled outside the site". I chose this over a note per line because the reason belongs to the payout, and one card says it once.
- **Undo warnings.** Every undo says the distributor is not emailed; an undo of a settlement made by a "got this money" void also says the payout will show to the distributor as voided, with its reason, and asks staff to tell them.
- **Two payouts on one order.** The Void panel says: if an order is in two payouts, void the one the distributor did not get before the one they got (a "got" void settles the order, which then locks the other payout).
- **Admin share words.** A share only settled reads "Settled outside the site"; one partly paid out and partly settled reads "Paid out, part settled outside the site" (order page, Orders list, distributor page).

Choices made in this document, which the owner can change: a cancelled prepaid order refunds in the same step; existing distributors get their trusted number from staff before their first payout; the duplicate-name rule ignores case, spaces and punctuation; "this week" is today to today + 6; every "did not get this money" void emails the distributor (the existing "Payout voided" email, no new email type); voided payouts reach the distributor through a separate view, `my_voided_payouts`, so an older portal never shows one as paid (the original of a corrected payout is left out); `tests/auth/local.ts` reads the mailbox address from the stack it runs on (`MAILPIT_URL` from `supabase status`), so tests can run on an isolated stack; the kept copy of a typed payout account remembers whether the "sign in again" step was open, so a reset returns the distributor to it; Go back empties the form; the kept copy is removed when every field is empty and that step is closed; the refusals for a settled order are shown in place of Correct, Void and Void return, not only after a refusal.

Technical choices made here, which the owner can change:

| Choice | Why |
|---|---|
| Separate `sm_*` tables rather than adding supermarkets to Phase 1 `orders` | The two cycles run in opposite orders (pay first vs deliver first); one table would weaken Phase 1's status rules |
| Adjustments are worked out, not stored | One source for what is owed; nothing to keep in step |
| Supermarket prices in their own table | Distributors can read Phase 1 prices; supermarket prices stay admin only |
