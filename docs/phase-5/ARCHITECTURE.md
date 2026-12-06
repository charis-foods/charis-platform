# Business Records (Phase 5): Architecture

**Status:** Draft v18, 6 December 2026 (v18: review round 17 of PR #52: an unanswered request is sent again only on a press, typos; v17: review round 16 of PR #52: a stored key never used by a new form, missing files marked by the server, the interest part required, the Months CSV, every CSV checked against its screen, delivery charge and loose settlements in the fixtures; v16: review round 15 of PR #52: the Counted total on Entries, the Months CSV kept after each lock, key scope per record, stale authors for every record, payee name clashes; v15: review round 14 of PR #52: settings tests, release check without a production distributor, no reason on a file add, the stale author source; v14: review round 13 of PR #52: list totals from the server, re-lock after a restore, the release way back step, repayments on a switched-off lender, the salary-month filter, file changes and the version; v13: review round 12 of PR #52: voided records read-only in every write, the way back reverts the screens only, the file-read functions and grant, the staff-row lock, the confirm flags and key refusal, name normalising; v12: review round 11 of PR #52: reads only through named functions, the detail and history functions, voided rows count 0, a lender change refused while repayments stand, payees fixed on repayments and salaries, file actions in the history, lock-race outcomes, the Months differences, keys cleared on sign-out; v11: review round 10 of PR #52: history for payees made while recording and for receipt changes, payee totals in and out, payees on loan and salary entries, the salary-batch repeat, the launch timing; v10: review round 9 of PR #52: the changed-since panel on reopened months, loan edits moving their cash entry, switched-off payees by id, interest-only repayments, staff dates in order, the settings figures; v9: review round 8 of PR #52: one reply envelope, `admin_br_entries` told its figure, new payees and lenders on edit, partial-write tests, a transaction id on `br_requests`, the owner's instruction as the yes for the main-doc lines, cost and first-use watch; v8: review round 7 of PR #52: refusals returned as values, the sales and payout list screens, staff payees read-only outside Salaries, the year figures defined, `record_id` for batches, append-only and duplicate tests; v7: review round 6 of PR #52: a named write-once trigger for `br_requests`, keys scoped to the admin and function, the duplicate rule in one wording, CSV of every matching row, the counted column of each list, per-case concurrency outcomes, storage tests, removal of `name_key`, small rules; v6: review round 5 of PR #52: a stored refusal is returned as itself and the next try uses a new key with files uploaded again, `br_requests` result written once, the date re-check for every record, the duplicate match rule, the payee kind change, tests; v5: review round 4 of PR #52: one request-key rule for every write and where it is checked, typed payees, owner money with no category, a possible-duplicate warning, more tests, the first-release way back, removal gates; v4: review round 3 of PR #52 under the owner's "just build and merge" of 6 December 2026: salaries counted by the date paid, voided loans owe nothing, request keys on every write as main §4.4, voided records read-only, files on loans, the full personal-data list, restore with locked months, the Phase 5 confirmations; v3: review round 2 of PR #52 and the owner's answer of 6 December 2026 that a salary needs both its months open: signed "got this money" payouts, repayments refused on voided loans, loan_received entries edited only through the loan, the pay-list months, a repayment's loan fixed, the admins lock first, personal-data removal, restore order, the share of expenses, more tests, new payees under the request key, loans not dated after today, the CSV sign; v2: the five-reviewer review of PR #52 and the owner's answers of 6 December 2026: payouts voided as "got this money", lock order, every record under the month lock, one request table for repeats, system categories, drill-down functions, the receipt flow, change history, release order, tests, §4 to §13). Not built.
**Read with:** `docs/ARCHITECTURE.md` (every rule there still applies), `docs/phase-3/ARCHITECTURE.md` (supermarket payments and distributor payouts, which the reports read), `docs/phase-5/PRD.md` (what), `docs/phase-5/DESIGN.md` (screens), `docs/phase-5/mockups/` (the screens).

Everything about Phase 5 lives in `docs/phase-5/`. `docs/ARCHITECTURE.md` is not changed by this document. §12 lists what Phase 5 adds to it and to `CLAUDE.md`; whoever builds Phase 5 applies those changes in the same pull request, with the owner's yes.

Phase 5 adds a private ledger to the staff admin. Admins record every naira that leaves the business and every naira that comes in other than sales. Sales and distributor payouts are read from the Phase 1 and Phase 3 tables, never typed again. The database works out every report figure.

---

## 1. How the parts connect

```mermaid
flowchart LR
  ADMIN(["Charis admin"]) --> ACCESS["Cloudflare Access"] --> ADM["Staff admin · Business records<br/>/records · /entries · /salaries · /loans<br/>/reports · /months · /settings"]
  subgraph SB["Supabase (same project)"]
    FN["br_* functions<br/>security definer · is_admin() · expected_version<br/>month advisory locks"]
    T[("br_requests · br_entries · br_entry_versions<br/>br_category_groups · br_categories · br_payees · br_staff<br/>br_loans · br_months · br_month_events · br_files<br/>br_change_history")]
    P1[("Phase 1: payment_credits · refunds")]
    P3[("Phase 3: sm_payments · sm_refunds<br/>distributor_payouts · sm_adjustment_settlements")]
    V["admin_br_* report and list functions"]
    EF["get-record-file"]
    ST[("Storage: private 'records' bucket")]
  end
  ADM -- "supabase-js, admin session (aal2)" --> FN
  ADM --> V
  V --> T
  V --> P1
  V --> P3
  ADM -- "upload (insert only)" --> ST
  ADM -- "open a receipt" --> EF --> ST
```

## 2. What changes where

| Place | Change |
|---|---|
| `supabase/migrations/` | One migration for the tables, RLS, functions and seeds (no views: reads go through the `admin_br_*` functions) in §4 to §8, plus the bucket and its policies. Additive only: no existing table, function or policy changes. |
| `apps/admin/src/records/` | The new section (§9). The admin bar gains **Business records**. |
| `supabase/functions/get-record-file/` | Opens a receipt or loan file for an admin (§8.2). |
| `packages/shared/` | Nothing new. Money and date helpers are reused. |
| `scripts/test-world.ts` | A Phase 5 set of records in every state, with `expected` figures (§10). |
| `scripts/check-auth` recorded values | The `records` bucket, its policies and grants, and the anon refusals in §12. |
| `apps/portal`, `apps/website` | Nothing. No Phase 5 code reaches them, and a build check proves it (§10). |

## 3. Principles carried over

- **Records only.** No money moves through the site (owner, 5 and 6 December 2026). An entry is written after the money moved.
- **Every write is an RPC.** Tables have no insert, update or delete grant for `authenticated`. Every function checks `is_admin()` (which includes `session_is_live()` and aal2), locks what it needs in the order in §6.0, takes `expected_version` for changes, writes history in the same transaction, and works out totals itself (main ARCHITECTURE §7).
- **Nothing is deleted.** Entries and loans are voided with a reason; categories and payees are switched off; staff get a left month. History tables are append-only (`private.keep_fixed`).
- **Money in kobo,** `bigint`, above zero; direction is fixed by the kind, never a negative amount.
- **Dates are Nigerian dates** (`date`, `Africa/Lagos`, from `private.clock_now()`); a month is `date_trunc('month', d)::date`.
- **Keep it simple** (owner, 5 December 2026): no approvals, no schedules, no background jobs, no emails.

## 4. Data

All tables are in `public`, RLS on, with no direct select, insert, update or delete grant to `authenticated` or `anon`: admins read only through the `admin_br_*` functions in §8.1 (each checks `is_admin()`), and write only through the `br_*` functions. Rules that read another table (a category's group or `is_other`) are enforced by the `br_*` functions, not by check constraints.

| Table | Columns |
|---|---|
| `br_requests` | one row per write request, for repeats: `key` (primary key), `created_by`, `function`, `request_hash` (of every argument, lines and flags included), `result jsonb` (the outcome, a refusal included), `record_id`, `txid` (`txid_current()` at insert), `at`. Used by every `br_*` write function (§6.0). A repeat with the same key and hash returns `result`. With a different hash: if the stored result is a success (`result->>'result' = 'done'`), it returns `{ "result": "already_recorded", "record_id" }`, which the screen treats as saved and opens; if the stored result is a refusal, it returns that refusal unchanged. After any refusal the screen starts a new key (and uploads its kept files again under it, §8.2), so a confirmation (`confirm_duplicate`, `confirm_second`) or a retry after a reopen is a new request. A repeat is matched on `key`, `created_by` and `function`; the same key from another admin or for another function is refused with `{ "result": "key_in_use" }`. Its trigger is `private.br_requests_write_once` (not `keep_fixed`, which would let listed columns change again): it refuses any delete and any update except setting `result` and `record_id` from null while `txid` equals the current transaction, and lets the §8.4 owner step through exactly as `keep_fixed` does. |
| `br_category_groups` | `id`, `name` (unique), `kind` (`expense` / `machinery` / `income`), `sort`. Seeded with the seven groups in PRD §5.2. Changed only by migration. |
| `br_categories` | `id`, `group_id`, `name` (unique within the group, by normalised key), `system` (`other` / `salaries` / null), `active`, `version`. Seeded with PRD §5.2: each group's Other has `system = 'other'`, People › Salaries and wages has `system = 'salaries'`. A system category can be renamed, never switched off. A category with entries is never deleted. |
| `br_payees` | `id`, `name`, `name_key` (the name trimmed, lower-cased and with runs of spaces made one; punctuation kept; unique), `kind` (`supplier` / `staff` / `lender` / `other`), `note`, `active`, `version`. |
| `br_staff` | the pay list (PRD §5.3): `id`, `payee_id` (unique, a `staff` payee), `role_title`, `usual_pay_kobo` (above zero), `started_on`, `left_on` (first of the month they left, or null), `version`. On the salary sheet for a month while `started_on` is on or before that month's last day and (`left_on` is null or `left_on` is on or after the salary month), so the month someone starts and the month they leave are both included. |
| `br_loans` | `id`, `lender_payee_id`, `received_on`, `amount_kobo` (above zero), `method`, `terms_note`, `version`, `created_by`, `created_at`, `voided_at`, `voided_by`, `void_reason`. |
| `br_entries` | one row per money movement: `id`, `request_key` (the `br_requests` key that made it), `kind` (below), `direction` (`out` / `in`, fixed by `kind`), `paid_on`, `amount_kobo` (above zero), `category_id`, `payee_id` (nullable), `method` (`transfer` / `cash` / `cheque` / `pos`), `reference`, `note`, `salary_month` and `staff_id` (salary only), `loan_id` (`loan_received` and `loan_repayment`), `interest_kobo` (`loan_repayment`: required, 0 to `amount_kobo`; blank is refused as `invalid`), `version`, `created_by`, `created_at`, `voided_at`, `voided_by`, `void_reason`. |
| `br_entry_versions` | append-only: `entry_id`, `version`, the full row as `jsonb`, `action` (`recorded` / `edited` / `voided`), `reason` (required from version 2), `by`, `at`. Written by every create, edit and void. |
| `br_files` | `id`, `entry_id` or `loan_id` (exactly one), `storage_path` (unique), `mime_type` and `size_bytes` (as Storage recorded them at upload, never typed by the browser), `added_by`, `added_at`, `removed_at`, `removed_by`, `remove_reason`. At most 3 not-removed files per entry or loan. `keep_fixed('removed_at,removed_by,remove_reason')`: those are set once, by `br_remove_file`; nothing else changes and nothing is deleted except by the §8.4 owner step. |
| `br_months` | `month` (first day, primary key), `locked` (boolean), `version`. A month with no row is open, version 0; lock and reopen insert the row if missing. |
| `br_month_events` | append-only: `month`, `action` (`locked` / `reopened`), `reason` (required for `reopened`), `data jsonb` (required for `locked`: the month's distributor sales, supermarket sales and payouts at that moment), `by`, `at`. |
| `br_change_history` | append-only: `table_name`, `row_id`, `action` (`created` / `edited` / `voided` / `switched_off` / `switched_on` / `file_added` / `file_removed`), `before jsonb`, `after jsonb`, `reason` (required for loan edits and voids, staff pay changes and file removals), `by`, `at`. Written by `br_record_loan`, `br_edit_loan`, `br_void_loan`, every `br_save_*`, a payee or lender created inside `br_record_entry`, `br_edit_entry`, `br_record_loan` or `br_edit_loan` (action `created`), and `br_add_files` and `br_remove_file` (table `br_files`, actions `file_added` with no reason and `file_removed` with the reason). |

**Entry kinds** (`kind`, with its direction and category):

| Kind | Direction | Category | Made by |
|---|---|---|---|
| `expense` | out | an active category in an `expense` or `machinery` group, not Salaries and wages | `br_record_entry` |
| `salary` | out | always Salaries and wages; `payee_id` is the staff member's payee | `br_record_salaries` only |
| `loan_repayment` | out | none; `payee_id` is the loan's lender | `br_record_entry` |
| `owner_out` | out | none | `br_record_entry` |
| `other_income` | in | an active category in the `income` group | `br_record_entry` |
| `loan_received` | in | none; `payee_id` is the loan's lender (a lender change in `br_edit_loan` updates it) | `br_record_loan` only |
| `owner_in` | in | none | `br_record_entry` |

An entry in a category with `system = 'other'` needs a note.

## 5. Money rules

All figures are worked out by the database, by Lagos month of the date named. A salary counts in the month it was paid (`paid_on`), not the month it is for, as every other figure is cash basis (owner, 6 December 2026, Q2; builder choice from review round 3); the lock still needs both months open (§6.1).

| Figure | Rule |
|---|---|
| `br_sales_distributor(month)` | Σ Phase 1 `payment_credits.amount_kobo` not voided, by `credit_date` − Σ Phase 1 `refunds.amount_kobo` by `refund_date` (Phase 1 refunds are never voided) |
| `br_sales_supermarket(month)` | Σ `sm_payments.amount_kobo` not voided, by `received_on` − Σ `sm_refunds.amount_kobo` not voided, by `refunded_on` |
| `br_payouts(month)` | Σ `distributor_payouts.total_kobo` not voided, by `paid_on` + Σ over `sm_adjustment_settlements` not undone whose `payout_id` is a voided payout of (+`amount_kobo` for kind `share`, −`amount_kobo` for kind `adjustment`), by that payout's `paid_on` (a payout voided as "got this money", owner, 6 December 2026). Phase 3 stores both kinds as positive amounts (`private.sm_add_settlement`), so the sign comes from the kind, as in Phase 3's own settled figures; with nothing undone this equals the payout's `total_kobo`, and an undone settlement takes only its own line out. A correction voids the old payout with no settlements and records a new one, so each payout counts once. Settlements with no `payout_id` are not counted (PRD §6.3) |
| `br_other_income(month)` | Σ `other_income` entries not voided |
| `br_expenses(month)` | Σ `expense` + `salary` entries not voided, by group and category (machinery included in full, owner, 6 December 2026) |
| `br_interest(month)` | Σ `interest_kobo` of `loan_repayment` entries not voided |
| **Profit** | sales (both) + other income − expenses − payouts − interest |
| **Cash in** | sales (both) + other income + `loan_received` + `owner_in` |
| **Cash out** | expenses + payouts + `loan_repayment` (whole amount) + `owner_out` |
| **Net cash** | cash in − cash out |
| `br_loan_owed(loan)` | 0 for a voided loan (left out of the total owed; it keeps its Voided status); otherwise `amount_kobo` − Σ (repayment `amount_kobo` − `interest_kobo`) over repayments not voided. Never stored; §6.2 and §6.4 keep it at 0 or above, and a pgTAP test proves no path makes it negative. **Paid off** at 0 |

- The Phase 3 delivery charge (`sm_orders.delivery_charge_kobo`) is **not** read (owner, 6 December 2026).
- **Locked months and later corrections (owner, 6 December 2026):** a Phase 1 or Phase 3 payment, refund, payout or settlement corrected later moves the figure for its month, even a locked one, because those records belong to their own screens and are never blocked by a Phase 5 lock. `admin_br_month` compares the current sales and payouts with the `data` of the last `locked` event and returns the differences whenever the month has a `locked` event, open (reopened) or locked; locking again stores fresh `data`, which clears them. They are shown as "Sales changed since this month was locked" or "Payouts changed since this month was locked" with the amount.

## 6. Rules the functions enforce

### 6.0 Locks and order

Every write function takes `request_key` as its first argument, and runs in this order: take the caller's admins lock (step 0); insert the key into `br_requests` (`on conflict do nothing`, so two calls with the same key are serialised and the second waits); if the key already has a result, return it as §4 says and stop; otherwise take the locks below, then check (month lock, version, status, rules), then write, and store the outcome (success or refusal) in `br_requests.result` in the same transaction. Every reply uses one envelope: a success is `{ "result": "done", "record_id", … }` (a salary batch adds `entry_ids`), and every refusal is `{ "result": "<code>", … }` with a code other than `done` (`month_locked` with `month`, `stale` with `by`, `at`, `version` (`by` and `at` from the newest of the record's last `br_entry_versions` row and its `file_added` or `file_removed` history rows for entries; the newest `br_change_history` row for loans, categories, payees and staff; the newest `br_month_events` row for months), `possible_duplicate` with `matches`, `already_paid` with `people`, `invalid` with `fields`, and so on), never raised, so the request row and its stored refusal commit; a raise is only for an unexpected error, which rolls back and stores nothing. (The Phase 1 helper `private.refuse`, which raises, is not used by `br_*` functions.) For a salary batch `record_id` is null and `result` lists the `entry_ids`, so a repeat with a different hash returns `{ "result": "already_recorded", "entry_ids" }` and the screen shows "Saved: N salaries, total ₦X" with a link to Entries filtered by kind salary and that salary month (`admin_br_entries` takes `salary_month` as a filter); for a loan it is the loan id; `br_entries.request_key` is not unique. So a retry after a lost reply returns the first outcome even if the month was locked or the record changed meanwhile. (Main ARCHITECTURE §1.1 lists idempotency keys on every action as left out of release 1; Phase 5 is the stated exception, §12.)
0. The caller's `admins` row `for share` (`private.require_admin()`, main ARCHITECTURE §7.2), so a removed admin's call is refused.
1. `pg_advisory_xact_lock` on each month it reads as locked or writes into, for both the old and the new date (and, for a salary, its `salary_month`), lowest month first (key: a fixed Phase 5 namespace + the month as `yyyymm`). Lock and reopen take the same lock, so a month cannot be locked while a record dated in it is being written.
2. The loan row `for update`, then its `voided_at` checked, before any repayment is recorded, edited or voided, or the loan edited or voided. A repayment's loan never changes (§6.2), so only one loan is ever locked.
3. The `br_staff` rows `for update`, in id order, before the already-paid check.
4. The entry or loan row `for update`, then its `version` is compared. Every function that learned a record's old date or month from the record before this lock (edit and void of entries and loans, `br_add_files`, `br_remove_file`) re-reads the date here and refuses as stale if its month is not one it locked.

### 6.1 The month lock

Every function that writes or changes a dated record (an entry, a salary, a loan or its `loan_received` entry, a repayment) or adds or removes a file refuses when any affected month, old or new, is locked: `{ "result": "month_locked", "month": "2026-11" }`, naming the lowest locked month when more than one is. A repayment's affected months are its own `paid_on` months only, not its loan's `received_on` month. A salary needs both its salary month and the month it was paid open (owner, 6 December 2026); both are locked in step 1, lowest first. A salary batch with any line refused this way is refused whole. Category, payee and staff changes are not dated and are not refused; they never change a past amount, and their history is in `br_change_history`.

### 6.2 Entries
- `br_record_entry(request_key, kind, paid_on, amount_kobo, category_id, payee_id or new_payee_name, method, reference, note, loan_id, interest_kobo, file_paths[], confirm_duplicate)` returns the entry. It refuses kinds `salary` and `loan_received`. A `new_payee_name` creates the payee in the same transaction, under the same request key, so a repeat after a lost reply returns the first result instead of refusing the name. Its kind is `supplier` for money out and `other` for money in (a new lender is `lender`); the admin can change it on the Payees tab. A name that matches an existing payee by `name_key` uses that payee if it is on, and is refused with "{name} is switched off" if it is off. Owner money in and out take no category and no payee. The screen suggests existing payees whose names start with or contain what is typed (builder choice, review round 4), so a near-same name is picked rather than typed again.
- `br_edit_entry(request_key, entry_id, expected_version, fields…, reason)`: the `kind` never changes (void and record again instead). Every other field can change (date, amount, category, payee, method, reference, note; for a repayment the interest part; for a salary the amount, date, method and note). A salary edit cannot change `staff_id`, `salary_month` or the payee; a repayment edit cannot change `loan_id` or the payee (void and record again); their payee always comes from the staff member or the loan. Refused when voided. Keeping a category that has since been switched off is allowed; only changing to a switched-off category is refused. A repayment's `paid_on` cannot be before its loan's `received_on`, and a loan's `received_on` cannot move after its first repayment not voided. `br_edit_entry` also accepts `new_payee_name` in place of `payee_id`, with the same rules as recording. A `loan_received` entry is never edited, voided or given files here: it changes only through its loan (§6.4), and its entry page links there.
- `br_void_entry(request_key, entry_id, expected_version, reason)`. A `loan_received` entry is voided only by voiding its loan. A void cannot be undone (owner, 6 December 2026).
- Refused when: the amount is missing, zero or below zero; a required field (date, method, and the category for an expense or other income) is missing; `paid_on` is after today in Lagos; the category is switched off (new entries and category changes only); the category does not fit the kind (§4); a `system = 'other'` category has no note; a repayment's `interest_kobo` is more than its amount; a repayment, or an edit of one, would take the loan below ₦0 owed; the repayment's loan is voided; the payee or lender picked by id is switched off (new records and payee changes only, as for categories; a repayment's lender comes from its loan and is never refused for being switched off); the reason is empty (edit, void). An interest-only repayment (interest equal to the amount) is allowed on a loan that owes ₦0.00, so a last interest charge after the principal is repaid still counts as loan interest.
- **Repeats.** Every write (create, edit, void, add or remove a file, lock, reopen, save a category, payee or staff member) takes a `request_key` recorded in `br_requests`; a repeat with the same key and hash returns the first result, so a double press never shows "Changed by…". The screen keeps each key and its exact request in `localStorage` per admin, form and record (the entry, loan, month, category, payee or staff id) before the first call, reuses them on a retry and after a reload, and removes them only after a definite success, a refusal that created nothing, or sign-out, as main ARCHITECTURE §4.4. A stored key is never used for a different request: when a form opens and finds a stored request with no answer, it shows that request's values with "We didn't hear back about this one. Send it again to check." and sends it again, as it is, only when the admin presses Send (a page load never sends anything, main §4.4); only after its answer does the form clear and take a new key. A new or changed request always gets a new key; buttons are disabled while sending.
- **Possible duplicate (builder choice, review round 4):** `br_record_entry` warns when an entry not voided matches: kind, date and amount are equal and either both payees are set and equal, or at least one side has no payee and both references are set and equal; otherwise no warning. The check is advisory and takes no lock (two tabs at the same moment can both pass). It refuses returning `{ "result": "possible_duplicate", "matches" }`; the screen lists them and the admin records it anyway only with `confirm_duplicate` ("This is a different payment").
- **Voided records are read-only:** `br_edit_entry`, `br_void_entry`, `br_edit_loan`, `br_void_loan`, `br_add_files` and `br_remove_file` refuse a voided entry or loan (`{ "result": "voided" }`).
- A stale `expected_version` returns `{ "result": "stale", "by", "at", "version" }`; the screen shows "Changed by {name} at {time}. Reload to see it." with the typed values kept.

### 6.3 Salaries
- `admin_br_salary_sheet(salary_month)` returns each staff member on the pay list for that month with `usual_pay_kobo` and any salary entries not voided already recorded for that month (amount, date).
- `br_record_salaries(request_key, salary_month, paid_on, method, lines[{staff_id, amount_kobo, note, confirm_second}])` (the `confirm_second` flag is per line) writes one `salary` entry per line in one transaction, with the §6.1 and §6.2 rules.
- A line for a person who already has a salary not voided for that month is refused unless its `confirm_second` is true; the refusal lists those people, with amount and date, so the screen can ask "Record another?". Two lines for the same person in one batch are refused. A line for someone not on that month's sheet (§4) is refused (`not_on_sheet`). `salary_month` must be the first day of a month. A batch with no lines is refused.

### 6.4 Loans
- `br_record_loan(request_key, lender_payee_id or new_lender_name, received_on, amount_kobo, method, terms_note, file_paths[])` writes the loan, its `loan_received` entry and a `br_change_history` row together. `received_on` cannot be after today in Lagos, and its month must be open.
- `br_edit_loan(request_key, loan_id, expected_version, fields…, reason)` changes lender (by id or `new_lender_name`; refused while the loan has a repayment not voided, "This loan has repayments, so its lender can't change. Void its repayments first."), date, amount, method or terms; the amount cannot drop below the principal already repaid; `received_on` cannot be after today; both the old and the new month must be open. The `loan_received` entry follows in the same transaction (its own version and `br_entry_versions` row).
- `br_void_loan(request_key, loan_id, expected_version, reason)` is refused while a repayment not voided exists; it voids the `loan_received` entry too.

### 6.5 Months
- `br_lock_month(request_key, month, expected_version)` and `br_reopen_month(request_key, month, expected_version, reason)`. Only a past or the current month can be locked; locking a locked month and reopening an open month are refused as stale. Reopen needs a reason. Lock stores the month's distributor sales, supermarket sales and payouts in the event's `data`.

### 6.6 Categories, payees and staff
- `br_save_category`, `br_save_payee`, `br_save_staff`, each with `request_key` and `expected_version`; each locks its row `for update` before its version and rule checks (`br_save_staff` before the salary-range check). Names are checked for duplicates by their normalised key. A system category cannot be switched off. A staff pay change needs a reason; adding, renaming and switching off need none (builder choice, review round 4: PRD §9's "why" is recorded where a reason is asked). Each writes `br_change_history` with before and after. Staff come off the pay list by their left month, never by switching off; staff payees are managed only on Salaries. `br_save_payee` also changes a payee's kind (supplier, lender or other), with history, and refuses a `staff` payee (staff are renamed and ended only on Salaries, through `br_save_staff`). Adding a staff member whose name is already a payee of any other kind is refused; a typed new payee name is inserted `on conflict (name_key) do nothing` and then selected, so two record or edit calls typing the same new name share one payee. `br_save_staff` refuses any existing `name_key`, a staff payee included, with "{name} is already a payee. Rename that payee first, or pick a different name." (builder choice). A staff member's `started_on` or `left_on` cannot change so that a month holding one of their salaries not voided falls outside the range, and `left_on` cannot be before `started_on`.

## 7. Access

| Object | Admin (aal2, live session) | Distributor | anon |
|---|---|---|---|
| Every `br_*` table and `admin_br_*` function | read through the `admin_br_*` functions | none | none |
| `records` bucket | insert own uploads under `{own user id}/{request key}/{file uuid}`; no read, update or delete | none | none |
| `get-record-file` | yes | refused | refused |

- **Decision (owner, 6 December 2026):** every admin can record and read business records ("for now our admin is still our staff. we can change later"). A later staff role would not get them.
- No Phase 5 column sits on any row a distributor can read, and no Phase 5 view joins a distributor-readable view (ARCHITECTURE §5.3).

## 8. Functions and files

### 8.1 Reports and lists
| Function | Returns |
|---|---|
| `admin_br_month(month)` | every figure in §5 for that month, by group and category, plus the lock status, every reopen, and the "changed since locked" differences |
| `admin_br_year(year)` | the 12 months with income, spending (expenses + payouts + loan interest), profit (income − spending), status, and the running year-to-date profit (the columns PRD §6.2 and DESIGN §2.7 show) |
| `admin_br_by_category(from, to)` | each category's total and its share of total expenses (machinery included; payouts and loan interest are not categories), rounded to one decimal place, highest first; both dates included; `from` after `to` refused; an empty range returns no rows |
| `admin_br_loans()` | each loan with received, principal repaid, interest paid, still owed, paid off |
| `admin_br_machinery(year)` | every machinery entry not voided in that year, with the total |
| `admin_br_entries(filters, figure)` | the entries behind any entry figure (search text over note, payee and reference; kind; category; group; payee; loan; month; salary month; method; voided or not), newest first, 25 a page; a voided row shows with `counted_kobo` 0 and never adds to a total; a list opened from a report figure never includes voided rows; `figure` names the report figure it was opened from (`expense`, `other_income`, `interest`, `repayments`, `loan_received`, `owner_in`, `owner_out`, or none from the Entries screen) and sets `counted_kobo`: `interest_kobo` for `interest`, `amount_kobo` for every other |
| `admin_br_sales_lines(month, kind)` (screen `/records/sales`) | the Phase 1 credits and refunds (`kind = distributor`) or Phase 3 payments and refunds (`kind = supermarket`) behind the sales figures, with order or account, date and amount |
| `admin_br_payout_lines(month)` (screen `/records/payouts`) | the payouts and "got this money" settlements behind the payouts figure |
| `admin_br_settings()` | each category with its number of entries, and each payee with its kind, number of entries, and this year's money out to it and money in from it, shown separately (Categories and payees screen) |
| `admin_br_months()` | every month from the first month with any Phase 1, Phase 3 or Phase 5 money to the current month, its status, who locked it and when, every reopen with date, who and reason, and, for each month with a `locked` event, the sales and payouts differences against the last lock (the same shared function as `admin_br_month`) |
| `admin_br_entry(id)` | one entry with its versions, its files (each with `present`, read from `storage.objects` inside the function, so a missing one is marked before any click) and its history, and the last version's author and time for the stale message |
| `admin_br_loan(id)` | one loan with its repayments and the running still owed after each, its files (with `present`, as for entries) and its history |
| `admin_br_staff()` | every pay-list row (including people who left) with started, left, usual pay and history |
| `admin_br_history(table, id)` | the `br_change_history` rows of one category, payee, staff member or loan, newest first |

Each figure and the list it opens are built from the same SQL (a shared private function per figure), so they cannot differ (PRD AC-56.2), and pgTAP proves it for every figure. Every list returns a `counted_kobo` column, the amount that row adds to the figure: the entry amount for expenses, income, loan received, repayments in the cash view and owner money, `interest_kobo` for the loan interest line, the signed settlement amount (share +, adjustment −) or `total_kobo` for the payouts line, and the credit or refund (refund −) for sales. The figure equals the sum of `counted_kobo`. Each list function also returns a `totals` object computed over every matching row in the same SQL (for `admin_br_entries`, `out_kobo` and `in_kobo` of rows not voided and `counted_kobo` (voided rows 0); for the sales and payout lists, `counted_kobo`), so the screen never sums only the loaded page; a list opened from the interest figure shows only rows with `counted_kobo` above 0. CSV is made in the browser and holds every row that matches the screen's current filters, fetching all pages first, not only the rows loaded (builder choice, review round 6). Lists with Download CSV: the monthly report, Entries (and every list opened from a report figure, which is Entries, sales lines or payout lines with a filter), the Months list (every month, status, who locked it and when, every reopen with date, who and reason, and any changed-since-lock amounts), the loans list, and the three Reports sections. Each CSV is built from the same function result as its screen. CSV rows: amounts as plain signed numbers in naira with two decimals (a loss or a fall is negative, for example `-2051500.00`), with a Profit or Loss word column beside a result, as on screen; the monthly CSV holds both the profit view and the cash view, each row labelled; dates as YYYY-MM-DD; text cells quoted, and a text cell starting with `=`, `+`, `-`, `@`, tab or carriage return prefixed by `'` so a spreadsheet never runs it as a formula. Amount cells are never prefixed. No new library.

### 8.2 Files
- Upload follows the Phase 1 receipt flow (main ARCHITECTURE §4.5): 1 to 3 files, JPG, PNG or PDF, up to 10 MB each (the bucket enforces type and size), uploaded first to `{admin user id}/{request key}/{file uuid}` without upsert, then the paths are passed to `br_record_entry` or `br_record_loan` (or `br_add_files(request_key, entry_id or loan_id, expected_version, paths)` for a saved one). The function checks each path is under this admin's id and this request key, that the object exists, and reads its type and size from Storage.
- If an upload fails before saving, nothing is saved and the files already uploaded are kept for the retry, as in Phase 1. After a refusal (a possible duplicate, a locked month), the next try is a new request key, so the screen uploads the kept files again under the new key before sending; the old uploads stay unattached, as in Phase 1. If the record saved but `br_add_files` fails, the entry page shows "Receipt not saved. Add it again." with the add-file button.
- `get-record-file` calls `can_read_record_file(file_id)` as the user (is_admin, file not removed) and then `record_file(file_id)` with the server key to find the path, as `get-receipt` does with its pair; `record_file` is granted to `service_role` only. It checks on every request, streams it with `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`, as `get-receipt` does. A missing object returns 404 and the screen shows "File missing".
- `br_remove_file(request_key, file_id, expected_version of its entry or loan, reason)` marks it removed (a file change, added or removed, raises `version` and writes a `file_added` or `file_removed` history row, not a `br_entry_versions` row); the object stays in the bucket (until a personal-data removal, §8.4). Removed files leave the receipt list and are named in the history only, never opened. A file whose object is missing can be removed the same way, which frees its place in the 3-file limit.

### 8.3 Backup and recovery (owner, 6 December 2026)
- Supabase backups do not include stored files. The owner accepted on 6 December 2026 that business-records receipts are not backed up, as for Phase 1 receipts, to be revisited if the accountant needs them as evidence.
- **If data is restored from a backup:** in this order, before any new record: (1) the Phase 1 and Phase 3 re-entry and bank check in main ARCHITECTURE §8 are finished; (2) an admin writes down, from the Months CSV the admin saves after each lock and reopen (DESIGN §2.8), which is kept outside the system, every month that was locked at the time of loss, then reopens, with the reason "Restored from backup", every month that came back locked and has records to re-enter; a "changed since locked" panel on a month locked in the backup is expected until step 4; (3) the admin re-enters every Phase 5 record made since the backup from the bank statements and paper receipts; with no saved CSV, the admin locks again every past month that has records, after step 3; (4) only then is every month that was locked at the time of loss locked again (including months locked after the backup was taken, which came back open), so each lock stores the right sales and payout figures; (5) the lead developer runs `check:auth`. A `br_files` row whose object is missing shows "File missing" and can be removed with a reason.

### 8.4 Removing personal data

Main ARCHITECTURE §7 "Removing personal data" gains Phase 5. When a person asks (a former staff member, a payee), the lead developer first applies main §7's checks (the period the law or Charis requires has passed) and does not remove a lender's details while a loan from them is not paid off; then, recording each step as in main §7: keeps as business records the amounts, dates, kinds, categories and months; replaces, for that person's rows only: `br_payees.name`, `name_key` and `note`; `br_staff.role_title`; `br_loans.terms_note` and `void_reason`; the `note`, `reference` and `void_reason` of their entries; `br_files.remove_reason`; every `reason` in `br_entry_versions`, `br_change_history` and `br_month_events` that names them; and the same fields inside the `br_entry_versions.row`, `br_change_history.before`/`after` and `br_requests.result` copies; and deletes their receipt and agreement files through the Storage API (SQL leaves them behind). Each replaced name and name_key becomes "Removed {payee id}", so the unique `name_key` never collides. Uploads never attached to a record (a save that failed) stay under `{admin id}/{request key}/`, as Phase 1 receipts do; at a removal they are listed and checked by hand. The `keep_fixed` triggers on `br_entry_versions`, `br_change_history` and `br_month_events`, and on `br_requests` apart from its write-once `result` and `record_id` (§4), allow only this owner step, as for the Phase 1 snapshots.

## 9. Admin routes

| Route | Screen (DESIGN §2) |
|---|---|
| `/records` | Monthly report, opening on the last full month |
| `/records/entries` | Entry list with filters; **+ Record** |
| `/records/entries/new?kind=…&loan=<loan id>` | Record an entry (the loan is chosen when opened from a loan) |
| `/records/entries/:id` | Entry with its files and history; Edit, Void |
| `/records/entries/:id/edit` | Edit an entry (kind fixed, reason) |
| `/records/salaries` | Record salaries; staff pay list and staff form |
| `/records/loans`, `/records/loans/new`, `/records/loans/:id` | Loans; record a loan; one loan with edit, void and repayments |
| `/records/reports` | Year at a glance, spending by category, machinery |
| `/records/months` | Lock, reopen and every event |
| `/records/sales?kind=distributor|supermarket&month=YYYY-MM` | Sales behind a report figure (DESIGN §2.11) |
| `/records/payouts?month=YYYY-MM` | Payouts behind a report figure (DESIGN §2.11) |
| `/records/settings` | Categories and payees |

All routes are lazy, as the other sections (`Later`).

## 10. Tests

A table in `tests/README.md` maps every Phase 5 acceptance criterion (AC-50.1 to AC-56.3, with AC-50.3) to the test that proves it, as main ARCHITECTURE §12 requires.

- **pgTAP:**
  - access for every table and function × signed out, distributor (each status), admin, admin without aal2;
  - every §6 refusal, one per function, including the month lock for `br_record_entry`, `br_edit_entry`, `br_void_entry`, `br_record_salaries`, `br_record_loan`, `br_edit_loan`, `br_void_loan`, `br_add_files` and `br_remove_file`, on the old and the new date;
  - repeats: same key and hash returns the first result (entry, salary batch, loan, files, and a new payee or lender typed with them); same key with different lines or flags after a success returns `already_recorded` with the record id, after a refusal returns that refusal; `possible_duplicate` then `confirm_duplicate` on a new key records one entry, and on the same key returns the stored refusal (the same for `confirm_second`); `br_requests.result` cannot be changed once set;
  - salaries: already paid refused without `confirm_second`, allowed with it; a voided salary not counted; two lines for one person refused; a batch with one line in a locked month refused whole; the salary month locked with the paid month open, and the reverse, each refused; someone in the month they started and the month they left accepted, the month before they started and the month after they left refused; a `salary_month` that is not the first of a month refused; an empty batch refused;
  - categories: a system category cannot be switched off; `expense` cannot use Salaries and wages; Other needs a note;
  - settings (AC-50.3): `br_save_category` refuses a name already in the group by normalised key and allows it in another group; `br_save_payee` refuses a duplicate `name_key` ("Ade Ltd" and " ade  ltd"); a system category can be renamed; rename, switch off, switch on and a payee kind change each write a `br_change_history` row with before and after; a stale `expected_version` returns `stale`;
  - every §5 figure on fixed data that also includes a supermarket order with a delivery charge and a settlement with no `payout_id` (both leave every figure and every `counted_kobo` sum unchanged), and that includes a voided entry, a corrected Phase 1 credit, a Phase 1 refund, a voided `sm_payment`, a voided `sm_refund`, a corrected payout, a payout voided as "did not get this money", one voided as "got this money" with a share line and a negative adjustment line (the figure equals its `total_kobo`), then one of its settlements undone (only that line leaves the figure), a loan with two repayments, a machinery entry and owner money;
  - every figure equals the sum of `counted_kobo` over the rows its list function returns (interest and payouts included);
  - a repayment dated before its loan was received refused; a loan's date moved after its first repayment refused; keeping a switched-off category on an amount edit accepted, changing to one refused; a staff date change that would drop a month holding their salary refused; a staff name already used by a supplier refused; a key reused by another admin or for another function refused;
  - boundaries: `paid_on` today and tomorrow in Lagos (clock set to 23:59 and 00:00 Lagos); records on the first and last day of a month; a repayment equal to owed and 1 kobo over; `interest_kobo` equal to the amount and 1 kobo over; a loan edited to exactly the principal repaid and 1 kobo below;
  - lock, reopen, lock again, and "changed since locked" compared with the last lock event after: a Phase 1 credit corrected, a Phase 1 refund, a voided `sm_payment`, a payout voided, and a "got this money" settlement undone, each moving only its own line;
  - lock a future month refused; lock a locked month and reopen an open month refused as stale;
  - salaries already recorded: `br_edit_entry` and `br_void_entry` on a salary refused with `month_locked` naming the salary month when only the salary month is locked, and naming the paid month when only that is locked; an edit moving `paid_on` into a locked month refused;
  - voided records: `br_edit_entry`, `br_void_entry`, `br_edit_loan`, `br_void_loan`, `br_add_files` and `br_remove_file` on a voided entry and on a voided loan refused; a loan whose only repayment is voided can be voided and can change lender; a voided loan shows ₦0.00 owed and is left out of the total;
  - a salary counts in its paid month's expenses, not its salary month's;
  - repeats on every write: a second call with the same key returns the first result (every create, edit, void, lock, reopen, file add and remove, and each `br_save_*`); the same key with a different hash returns `already_recorded` with the record id; a retry after the month was locked, or after the record changed, returns the first outcome, not `month_locked` or `stale`;
  - validation: for every writing function (entry, loan, salary line, staff pay), an amount of 0, −1 and missing refused and 1 kobo accepted; a missing date, method or required category refused; owner money with a category or payee refused;
  - possible duplicate: a second entry with the same kind, date, amount and payee refused without `confirm_duplicate` and accepted with it; a voided match not counted;
  - typed payees: a new payee gets supplier or other by direction, a new lender gets lender; a switched-off match refused;
  - reports: an empty date range returns an empty list; records on `from` and on `to` both included; `from` after `to` refused; records on 31 December and 1 January land in their own years; running totals match a hand-made list; each share is its category total over total expenses, rounded to one decimal place, with the rounding written in §8.1; no expenses gives no shares and no error;
  - lock clock: at 23:59 Lagos on 30 November, November can be locked and December cannot; at 00:00 Lagos on 1 December, December can be locked and January cannot;
  - loans: a repayment on a voided loan refused; a repayment edit changing `loan_id` refused; `br_edit_entry`, `br_void_entry`, `br_add_files` and `br_remove_file` on a `loan_received` entry refused; `received_on` today accepted and tomorrow refused (record and edit);
  - `br_change_history` rows for loan, staff, payee and category changes;
  - append-only: UPDATE and DELETE on `br_entry_versions`, `br_change_history` and `br_month_events` refused (as the table owner and as an admin); `br_requests` refuses delete and any update except the first set of `result` and `record_id`; the §8.4 owner step is the only way through;
  - versions: record, edit and void of one entry leave versions 1 to 3 with the right action, the full row, and a reason from version 2;
  - every §6 refusal comes back as a value in the one envelope and is stored, so the same key returns it again; a success is `result = 'done'`;
  - nothing partial: a two-line salary batch whose second line is refused (already paid, or not on the sheet) leaves no salary entry; a refused `br_record_entry` or `br_record_loan` with a new payee or lender name leaves no new payee; each leaves only its `br_requests` row;
  - a repayment dated in an open month on a loan received in a locked month is accepted; one dated in the locked month is refused;
  - a salary line for someone not on that month's sheet refused with `{ "result": "not_on_sheet", "people" }`;
  - after `br_edit_loan` changes the amount or date, the `loan_received` entry has the new amount and `paid_on` and a new `br_entry_versions` row, and `admin_br_month` cash-in moves from the old month to the new; after `br_void_loan` the entry is voided and cash-in drops by the loan amount;
  - "changed since locked": a month locked, then reopened, then a Phase 1 credit corrected, still shows the difference; locking it again clears it;
  - each month of `admin_br_year` equals `admin_br_month` for that month, and `admin_br_by_category` totals equal the month category figures;
  - an edit that lowers a repayment's interest part so the loan would owe below ₦0.00 refused; an interest-only repayment on a paid-off loan accepted; a switched-off payee picked by id refused; `left_on` before `started_on` refused;
  - every cash-view figure (loan received, repayments, owner money in and out) equals the sum of `counted_kobo` from `admin_br_entries` opened with that figure;
  - possible duplicate, every branch: payees both set and equal warns; payees both set and different with equal references does not; one side without a payee and references both set and equal warns; one side without a payee and a reference missing does not; a different kind, date or amount does not; a voided match does not;
  - a payee created inside a record or edit call has a `created` history row; adding a file writes a `file_added` row (no reason) and removing one writes a `file_removed` row with the reason; `br_files` refuses any change but the one-time removal; salary, repayment and loan-received entries carry the right `payee_id`; a salary batch repeated with a different hash returns its `entry_ids`; when both salary months are locked the lower is named;
  - each list's `totals.counted_kobo` equals its figure and the sum of `counted_kobo` over every page, including the interest figure; `out_kobo` and `in_kobo` equal the Entries totals;
  - `admin_br_months()` returns the same differences as `admin_br_month` for each month; a lender change on a loan with repayments refused; a payee change on a repayment or salary refused; voided rows count 0 in every total; there is no direct select on any `br_*` table for `authenticated`;
  - `admin_br_months()` starts at the first month with any money; `br_save_payee` on a staff payee refused.
- **Concurrency** (Node, two connections, as main ARCHITECTURE §12), each with its own expected outcome:
  - one success and one refusal, never both: two repayments on one loan sized so only one fits; a loan voided while a repayment on it saves; a loan edited down to the principal repaid while a repayment (with principal above ₦0) saves; two salary saves for one person and month; `br_save_staff` narrowing a person's dates racing a salary save for the month being dropped; a lock racing a reopen of the same month; two edits of one entry (the second is stale);
  - a lock racing a write into that month (a new entry, an edit moving an entry into it, `br_add_files`, a void, a salary with that salary month): either the write commits and then the lock commits, or the lock commits and the write returns `month_locked`; each order is forced with a held transaction, and no write row ever commits after the lock;
  - both succeed, without a deadlock, within a timeout: two edits moving different entries in opposite directions between two months;
  - either order is accepted, but no write commits after the admin's removal committed: `remove_admin` while that admin's `br_*` write runs;
  - both calls return the same single record: the same request key sent twice at once.
- **Storage** (Node): uploading to the `records` bucket signed out, as a distributor, as an admin without aal2, and as an admin into another admin's folder is refused; an admin's upload into their own `{user id}/{request key}/` folder works; read, update, delete and overwrite are refused for every role, admins included.
- **Edge Function** (Node): `get-record-file` signed out, as a distributor, as an admin without aal2, for a removed file, for a missing object, and with config missing; headers checked.
- **Files:** 3 files accepted and a 4th refused; 10 MB accepted and 10 MB + 1 byte refused; a wrong type refused; a path under another admin or another request key refused.
- **Vitest:** the CSV builder (quoting, commas, newlines, a text cell starting with `=`, `+`, `-`, `@`, tab or carriage return, a negative amount left as a number, a loss row with its word); the form checks; any new date helper under three time zones.
- **Playwright (headless, desktop and 375px):** the PRD §10 journey; every CSV (the monthly report in both views with a loss month, Year at a glance, Spending by category, Machinery, sales lines, payout lines, Entries, Loans and Months) compared row by row with its screen; a form reopened after a lost reply shows the unanswered request, sends nothing until Send is pressed, then resends it, and a new entry after it gets a new key; a missing file shows "File missing" with Remove when the page opens; an admin sees all seven section links (a select on a phone); on `/records/settings`, add, rename, switch off and on a category and a payee and change a payee's kind, with the duplicate message beside the field, "Always on" on system categories, staff payees read-only with "Managed on Salaries", and History listing the changes; the edit screen (every field, kind fixed, reason needed); an edit from a second tab after the first saved shows "Changed by…" with the typed values kept; a double click on Save entry, Save loan and Save salaries records once; salary ticks start empty and Save is disabled at 0; an already-paid person needs "Record another?"; the pay list add and edit, with a reason only for a pay change; lock, lock again and reopen need the second press, reopen needs a reason; a possible duplicate shows the match, needs the tick and records once; typing part of a payee name shows the suggestion; choosing a date in a locked month on a new entry, salary, loan or repayment shows the locked message and disables Save; a voided entry's Remove and picker are disabled; after an edit, the entry's history shows the old value, who, when and the reason; the monthly report opens on the last full month; each report figure opens its list, whose Counted total equals the figure; a paid-off loan is offered in the repayment picker and takes an interest-only repayment; Save stays disabled while a receipt is uploading; on a 375px phone the month select, search, filters, Show voided and Download CSV are all there; a save refused for a locked month (a new entry and a salary) shows the month by name ("November 2026") and a link to `/records/months`; a reply dropped, then a reload and Save again, records once; the loans list's CSV matches its table; a loan's files can be added and removed, and a missing one removed; on a loan received in a locked month, "+ Record a repayment" is enabled, a repayment dated in an open month saves, and one dated in the locked month shows the locked panel; a removed receipt leaves the list; a missing file can be removed; a locked entry's and a locked loan's message with Edit, Void and Remove disabled; a saved salary whose salary month is locked (paid month open) shows the panel naming the salary month; Months showing who locked each month and when, and two reopens, its Download CSV matching the list, and the "Download the Months CSV" message after a lock and a reopen; a distributor and a signed-out visitor refused on every `/records` route; no sideways scrolling at 375px on every screen; a CSV downloaded and compared row by row with the table, on a filtered Entries list of at least 26 matching rows over two pages (the CSV row count equals the list total and leaves out rows the filter hides), and the same for one report figure's list; the date field in a browser time zone other than Lagos. The real phone camera is checked by hand before release by the lead developer, on one iPhone and one Android phone, and the result is written in `tests/README.md`.
- **Build check:** the portal and website builds contain no `br_` or `/records` code.
- **Test world:** `npm run db:fresh` adds Phase 5 records across two months, one locked, with `expected` report figures checked by `check()`. It never runs against production.

## 11. Build and release order

1. Docs agreed (this PR).
2. Database: migration, pgTAP, concurrency tests, test world. Own branch, five-reviewer review, merge at 5/5 with CI green.
3. Admin screens and `get-record-file`, with Playwright. Own branch, review, merge.
4. **Release** (with the first release that includes Phase 5: if that is the launch itself, the checks below join launch steps 3 to 7 in main ARCHITECTURE §11.1; otherwise it is the next admin release after launch), following main ARCHITECTURE §11.1 "Releases after launch":
   - **Before:** main ARCHITECTURE §11.1 "Releases after launch" steps 1 to 3 apply (rehearsal on a local copy of the live migration set, the linked project printed and confirmed, a fresh backup).
   - **Order:** the migration (additive; the admin already live ignores the new tables), then `get-record-file`, then the admin build.
   - **Success signals:** `check:auth` (built as part of launch, main ARCHITECTURE §11.1; if it is not yet built when Phase 5 is released, the same checks are run by hand from its recorded values) passes with the new recorded values; the smoke check shows an admin sees `/records` and an empty report, and anon is refused on every `br_*` and `admin_br_*` object and on `get-record-file`; the distributor refusal is proved in the local rehearsal, pgTAP and Playwright and noted in the release note, because no distributor is created in production (main §11.1 step 7); `/version.json` shows the new admin build.
   - **First real use:** after release, the lead developer records the first real entry with a receipt (a real expense, never a test entry, since records are never deleted), opens the receipt, edits the entry with a reason and checks its history.
   - **Way back:** main ARCHITECTURE §11.1 "Releases after launch" step 8 (roll the Worker back in Cloudflare, commit a revert on `main` of the admin screens PR only, and fast-forward `release`; the migration and the `check:auth` recorded values stay, because the tables, bucket and policies stay), and redeploy the previous `get-record-file` if it failed; on the first release there is no previous one, so delete the function (the rolled-back admin no longer calls it) and mark its `check:auth` line as expected missing until it is deployed again. The tables, functions and bucket stay, unused and private; no data is removed.

## 12. Additions to the main architecture and CLAUDE.md

Applied in the build PR. The owner's instruction of 6 December 2026 ("once done start building this and review fix and merge you do not need my approval"; "dont ask questions just build and merge this to the end") is the yes for these lines:
- `docs/ARCHITECTURE.md`:
  - §2 and §4.2: the admin gains **Business records** (`/records/*`).
  - §3: `apps/admin/src/records/` and `supabase/functions/get-record-file/` in the layout.
  - §5.3: rows for the `br_*` tables and `admin_br_*` functions (admin only), and `record_file` added to the `service_role` grant list.
  - §6.1: a **Phase 5 (business records)** line listing the tables.
  - §7: the Phase 5 lock order (§6.0 here), and "Removing personal data" gains the Phase 5 step in §8.4 here.
  - §8: the private `records` bucket, `get-record-file`, the owner's acceptance that its files are not backed up, and the recovery order in §8.3 here, with every month locked at the time of loss locked again (Phase 1 and 3 first, then Phase 5, then re-lock) added to "If data is ever damaged".
  - §11.1: `check:auth` recorded values (the `records` bucket private, its insert-only policy, no read grant; anon refused on every `br_*` and `admin_br_*` object; `get-record-file` refused without a session) and the smoke check lines in §11 here; the "When something breaks" table gains "`get-record-file` failing: a receipt will not open: admins: redeploy the last good function".
  - §11.2: Phase 5 adds no service, vendor or job; its tables and the `records` bucket sit in the existing Supabase plan, watched with the rest.
  - §12: the Phase 5 tests in §10 here.
  - §14: the decisions in §13 below.
  - §1.1: the "Reports page" row notes that Phase 5 adds the business-records reports, and the "Idempotency keys on every action" row notes Phase 5 as the exception (every business-records write takes one, §6.0).
- `docs/DESIGN.md`: §4 Confirmation gains the Phase 5 actions (void an entry or loan, remove a file, lock and reopen a month, record another salary) and §9 rows for them and for the other Phase 5 extensions (the row highlight in `--charis-cream`, the "Always on" label, the Counted column), under the owner's build mandate of 6 December 2026.
- `CLAUDE.md`: Read first gains `docs/phase-5/`; the admin routes list gains `/records/*`.

## 13. Decisions

| Decision | Source |
|---|---|
| Phase 5 is business records: expenses, salaries, loans, machinery, delivery and logistics, other income, owner money; records and reports only | Owner, 6 December 2026 |
| Every admin can record and read them | Owner, 6 December 2026 |
| Sales count when the money arrives | Owner, 6 December 2026 |
| Machinery counted in full when paid | Owner, 6 December 2026 |
| Charis does not lend money | Owner, 6 December 2026 |
| The Phase 3 delivery charge is not counted | Owner, 6 December 2026 |
| Records from before launch allowed; no date after today | Owner, 6 December 2026 |
| Months are locked and can be reopened with a reason; the lock covers every dated record and file | Owner, 6 December 2026 |
| No bank or cash balances; bills recorded when paid | Owner, 6 December 2026 |
| "Other" with a note in every group | Owner, 6 December 2026 |
| Every rule first written as Proposed: edit with a reason (kind fixed), the starting categories, the salary flow, a loan is not income, the repayment limit, selling a machine as other income, owner money, no emails, POS as a method | Owner, 6 December 2026 (review of PR #52, D1) |
| A Phase 1 or Phase 3 correction still moves a locked month's sales or payouts, shown as "changed since locked" | Owner, 6 December 2026 (D2) |
| No undo of a void; record it again | Owner, 6 December 2026 (D3) |
| Business-records receipts are not in the backup, for now, with the recovery step | Owner, 6 December 2026 (D4) |
| A payout voided as "got this money" counts as money out while its settlement stands, signed by kind | Owner, 6 December 2026 (D5) |
| A salary needs both the month it is for and the month it was paid open | Owner, 6 December 2026 (review round 2, D6) |
| Loan interest is a report line, not a category; Salaries and wages and every Other are system categories | Builder, from the review of PR #52 (round 1, S4) |
| A repayment's loan is fixed (void and record again); new payees and lenders are created inside the record call | Builder, from the review of PR #52 (round 2, S3, S21) |
| Adding a file to a saved record needs no reason (removing one does) | Builder, from the review of PR #52 (round 14), changeable by the owner |
| The current month can be locked before it ends (PRD Q7 says "once it is checked"); a lock mid-month refuses that month's later records until reopened | Builder, from the review of PR #52 (round 11), changeable by the owner |
| Every write takes a request key, checked first; typed payees get a kind by direction and are suggested as you type; owner money has no category or payee; a possible duplicate entry needs "This is a different payment"; a reason is asked only where §6 says | Builder, from the review of PR #52 (round 4), under the owner's "just build and merge" of 6 December 2026 |
| A salary counts in the month it was paid; its person and salary month are fixed (void and record again); voided loans owe nothing; voided records are read-only; every write takes a request key; the Phase 5 two-step confirmations | Builder, from the review of PR #52 (round 3), under the owner's "just build and merge" of 6 December 2026 |
