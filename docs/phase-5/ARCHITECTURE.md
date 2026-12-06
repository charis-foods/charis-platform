# Business Records (Phase 5): Architecture

**Status:** Draft v1, 6 December 2026. Not built.
**Read with:** `docs/ARCHITECTURE.md` (every rule there still applies), `docs/phase-3/ARCHITECTURE.md` (supermarket payments and distributor payouts, which the reports read), `docs/phase-5/PRD.md` (what), `docs/phase-5/DESIGN.md` (screens), `docs/phase-5/mockups/` (the agreed screens, once approved).

Everything about Phase 5 lives in `docs/phase-5/`. `docs/ARCHITECTURE.md` is not changed by this document. §12 lists what Phase 5 adds to its sections; whoever builds Phase 5 applies those changes there in the same pull request, with the owner's yes.

Phase 5 adds a private ledger to the staff admin. Admins record every naira that leaves the business and every naira that comes in other than sales. Sales and distributor payouts are read from the Phase 1 and Phase 3 tables, never typed again. The database works out every report figure.

---

## 1. How the parts connect

```mermaid
flowchart LR
  ADMIN(["Charis admin"]) --> ACCESS["Cloudflare Access"] --> ADM["Staff admin · Business records<br/>/records/entries · /salaries · /loans<br/>/reports · /months · /settings"]
  subgraph SB["Supabase (same project)"]
    FN["br_* functions<br/>security definer · is_admin() · expected_version"]
    T[("br_entries · br_entry_versions · br_categories<br/>br_payees · br_staff · br_loans · br_months<br/>br_month_events · br_files")]
    P1[("Phase 1: payment_credits · refunds")]
    P3[("Phase 3: sm_payments · sm_refunds<br/>distributor_payouts")]
    V["admin_br_* views and report functions"]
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
| `supabase/migrations/` | One migration for the tables, RLS, functions and views in §4 to §8, plus the bucket and its policies. |
| `apps/admin/src/records/` | The new section (§9). The admin menu gains **Business records**. |
| `supabase/functions/get-record-file/` | Opens a receipt or loan file for an admin (§8.2). |
| `packages/shared/` | Nothing new. Money and date helpers are reused. |
| `scripts/test-world.ts` | A Phase 5 set of records in every state, with `expected` figures (§10). |
| `apps/portal`, `apps/website` | Nothing. No Phase 5 code reaches them, and a build check proves it (§10). |

## 3. Principles carried over

- **Records only.** No money moves through the site (owner, 5 and 6 December 2026). An entry is written after the money moved.
- **Every write is an RPC.** Tables have no insert, update or delete grant for `authenticated`. Every function checks `is_admin()` (which includes `session_is_live()` and aal2), takes `expected_version` for changes, writes the version history in the same transaction, and works out totals itself.
- **Nothing is deleted.** Entries, loans and staff are voided or switched off, with a reason. Old versions are kept (`private.keep_fixed` on history tables).
- **Money in kobo,** `bigint`, above zero; direction is a column, never a negative amount.
- **Dates are Nigerian dates** (`date`, `Africa/Lagos`); a month is `date_trunc('month', d)`.
- **Keep it simple** (owner, 5 December 2026): no approvals, no schedules, no background jobs, no emails.

## 4. Data

All tables are in `public`, RLS on, readable only through `is_admin()` policies, with no write grants to `authenticated` or `anon`.

| Table | Columns |
|---|---|
| `br_category_groups` | `id`, `name` (unique), `kind` (`expense` / `income` / `machinery`), `sort`. Seeded by the migration with the groups in PRD §5.2. Changed only by migration. |
| `br_categories` | `id`, `group_id`, `name` (unique within the group), `is_other` (true for each group's "Other": a note is required), `active`, `version`. Seeded with PRD §5.2. Admins add, rename and switch off; a category with entries is never deleted. |
| `br_payees` | `id`, `name`, `name_key` (normalised, unique), `kind` (`supplier` / `staff` / `lender` / `other`), `note`, `active`, `version`. |
| `br_staff` | the staff pay list (PRD §5.3): `id`, `payee_id` (unique, a `staff` payee), `role_title`, `usual_pay_kobo` (above zero), `started_on`, `active`, `version`. Not a sign-in account. |
| `br_loans` | `id`, `lender_payee_id`, `received_on`, `amount_kobo` (above zero), `terms_note`, `version`, `voided_at`, `voided_by`, `void_reason`. |
| `br_entries` | one row per money movement: `id`, `idempotency_key` (unique), `request_hash`, `kind` (below), `direction` (`out` / `in`, fixed by `kind`), `paid_on`, `amount_kobo` (above zero), `category_id` (required for `expense` and `other_income`, null otherwise), `payee_id` (nullable), `method` (`transfer` / `cash` / `cheque` / `pos`), `reference`, `note`, `salary_month` (first of the month, for salary entries), `staff_id` (for salary entries), `loan_id` (for `loan_received` and `loan_repayment`), `interest_kobo` (for `loan_repayment`: 0 to `amount_kobo`), `version`, `created_by`, `created_at`, `voided_at`, `voided_by`, `void_reason`. |
| `br_entry_versions` | append-only (`keep_fixed`): `entry_id`, `version`, the full row as `jsonb`, `reason` (required from version 2), `by`, `at`. Written by every create, edit and void. |
| `br_files` | `id`, `entry_id` or `loan_id` (one of them), `storage_path` (unique), `mime_type`, `size_bytes`, `added_by`, `added_at`, `removed_at`, `removed_by`, `remove_reason`. Up to 3 not-removed files per entry. |
| `br_months` | `month` (first day, primary key), `locked` (boolean), `version`. A month with no row is open. |
| `br_month_events` | append-only (`keep_fixed`): `month`, `action` (`locked` / `reopened`), `reason` (required for `reopened`), `by`, `at`. |

**Entry kinds** (`kind`, with its direction):

| Kind | Direction | Needs |
|---|---|---|
| `expense` | out | an `expense` or `machinery` category |
| `salary` | out | `staff_id`, `salary_month`; category fixed to "Salaries and wages" |
| `loan_repayment` | out | `loan_id`, `interest_kobo` |
| `owner_out` | out | nothing more |
| `other_income` | in | an `income` category |
| `loan_received` | in | `loan_id` (one per loan, created with the loan) |
| `owner_in` | in | nothing more |

Check constraints enforce the table above, `interest_kobo <= amount_kobo`, `paid_on <= current Lagos date` (checked in the functions, since `check` cannot read the clock), and a note when the category `is_other`.

## 5. Money rules

All figures are worked out by the database, from entries not voided, by `paid_on` month.

| Figure | Rule |
|---|---|
| `br_sales_distributor(month)` | Σ Phase 1 `payment_credits.amount_kobo` not voided, by `credit_date` − Σ Phase 1 `refunds.amount_kobo` by `refund_date` (owner, 6 December 2026: when the money arrives) |
| `br_sales_supermarket(month)` | Σ `sm_payments.amount_kobo` not voided, by `received_on` − Σ `sm_refunds.amount_kobo` not voided, by `refunded_on` |
| `br_payouts(month)` | Σ `distributor_payouts.total_kobo` not voided, by `paid_on`. A correction voids the old payout and records a new one, so each payout counts once. Shares "settled outside the site" are not counted (PRD §6.3) |
| `br_other_income(month)` | Σ `other_income` entries |
| `br_expenses(month)` | Σ `expense` + `salary` entries, by group and category (machinery included in full, owner, 6 December 2026) |
| `br_interest(month)` | Σ `loan_repayment.interest_kobo` |
| **Profit** | sales (both) + other income − expenses − payouts − interest |
| **Cash in** | sales (both) + other income + `loan_received` + `owner_in` |
| **Cash out** | expenses + payouts + `loan_repayment` (whole amount) + `owner_out` |
| **Net cash** | cash in − cash out |
| `br_loan_owed(loan)` | `amount_kobo` − Σ (repayment `amount_kobo` − `interest_kobo`), never below 0; **paid off** at 0 |

- The Phase 3 delivery charge (`sm_orders.delivery_charge_kobo`) is **not** read (owner, 6 December 2026).
- A Phase 1 or Phase 3 payment corrected or voided later moves the report figure for its month, even a locked one. The report shows "Sales changed since this month was locked" with the amount when that happens (§6.3), because the sales records belong to those phases and are never blocked by a Phase 5 lock.

## 6. Rules the functions enforce

### 6.1 Entries
- `br_record_entry(idempotency_key, kind, paid_on, amount_kobo, category_id, payee_id, method, reference, note, staff_id, salary_month, loan_id, interest_kobo)` returns the entry. A repeat with the same key and the same request returns the first result; with a different request it is refused (ARCHITECTURE §7.2).
- `br_edit_entry(entry_id, expected_version, fields…, reason)`: the `kind` never changes (void and record again instead). Refused when the entry is voided.
- `br_void_entry(entry_id, expected_version, reason)`. A `loan_received` entry is voided only by voiding its loan.
- Refused when `paid_on` is in the future, when the old or the new `paid_on` falls in a locked month, when a category is switched off (new entries only), or when a loan repayment would take the loan below ₦0 owed.
- Salary: a second salary entry for the same `staff_id` and `salary_month` is refused unless `confirm_second = true` (PRD AC-53.2).

### 6.2 Salaries
- `br_record_salaries(idempotency_key, salary_month, paid_on, method, lines[{staff_id, amount_kobo, note}])` writes one `salary` entry per line in one transaction, with the same rules as §6.1.
- `admin_br_salary_sheet(month)` returns each active staff member with `usual_pay_kobo` and any salary already recorded for that month.

### 6.3 Loans
- `br_record_loan(idempotency_key, lender_payee_id, received_on, amount_kobo, method, terms_note)` writes the loan and its `loan_received` entry together.
- `br_edit_loan` changes lender, date, amount or terms with a reason; the amount cannot drop below the principal already repaid. The `loan_received` entry follows it in the same transaction.
- `br_void_loan(loan_id, expected_version, reason)` is refused while a repayment not voided exists.

### 6.4 Months
- `br_lock_month(month, expected_version)` and `br_reopen_month(month, expected_version, reason)`. Only a past or the current month can be locked. Reopen needs a reason. Both write `br_month_events`.
- On lock, the function stores the month's sales and payout figures in the event's `data`, so the report can say when those figures have changed since (§5).

### 6.5 Categories, payees and staff
- `br_save_category`, `br_save_payee`, `br_save_staff` with `expected_version`. Names are checked for duplicates by their normalised key. Switching off keeps every past entry.

## 7. Access

| Object | Admin (aal2, live session) | Distributor | anon |
|---|---|---|---|
| Every `br_*` table and `admin_br_*` view or function | read through functions and views | none | none |
| `records` bucket | insert own uploads to `{entry or loan id}/{file uuid}`; no read, update or delete | none | none |
| `get-record-file` | yes | refused | refused |

- **Decision (owner, 6 December 2026):** every admin can record and read business records ("for now our admin is still our staff. we can change later"). A later staff role would not get them.
- No Phase 5 column sits on any row a distributor can read, and no Phase 5 view joins a distributor-readable view (ARCHITECTURE §5.3).
- Salaries are as private as the rest: there is no column-level split, because only admins can read any of it.

## 8. Functions and files

### 8.1 Reports
| Function | Returns |
|---|---|
| `admin_br_month(month)` | every figure in §5 for that month, by group and category, plus the lock status, the last reopen and the "changed since locked" amounts |
| `admin_br_year(year)` | the 12 months with profit, income, expenses, net cash, and running totals |
| `admin_br_by_category(from, to)` | each category's total and share of spending, highest first |
| `admin_br_loans()` | each loan with received, principal repaid, interest paid, still owed, paid off |
| `admin_br_machinery(year)` | every machinery entry in that year, with the total |
| `admin_br_entries(filters)` | the entry list behind any figure (kind, category, group, payee, month, method, voided or not), newest first, paged |

Each report figure and the sum of the entries it opens are the same query, so they cannot differ (PRD AC-56.2). CSV is made in the browser from what the function returned (PRD AC-56.3). No new library.

### 8.2 Files
- Upload follows the Phase 1 receipt flow (ARCHITECTURE §4.5): 1 to 3 files, PDF, JPG or PNG, up to 10 MB each, uploaded first, then attached by `br_attach_files(entry_id or loan_id, paths)`, which checks the paths are under that id and were uploaded by this admin.
- `get-record-file` checks `is_admin()` on every request and streams the file. No signed links (CLAUDE.md).
- `br_remove_file(file_id, reason)` marks it removed; the object stays in the bucket.

## 9. Admin routes

| Route | Screen (DESIGN §2) |
|---|---|
| `/records` | Monthly report (this month) |
| `/records/entries` | Entry list with filters; **+ Record** |
| `/records/entries/new?kind=…` | Record an entry |
| `/records/entries/:id` | Entry with its files and history; Edit, Void |
| `/records/salaries` | Record this month's salaries; staff pay list |
| `/records/loans`, `/records/loans/:id` | Loans; one loan with its repayments |
| `/records/reports/year`, `/records/reports/categories`, `/records/reports/machinery` | Other reports |
| `/records/months` | Lock and reopen |
| `/records/settings` | Categories and payees |

All routes are lazy, as the other sections (`Later`).

## 10. Tests

- **pgTAP:** access for every object × signed out, distributor (each status), admin, admin without aal2; every §6 refusal; repeats and stale versions; every §5 figure on fixed data that includes a voided entry, a corrected Phase 1 credit, a voided `sm_payment`, a voided and a corrected payout, a refund, a loan with two repayments, a machinery entry, owner money, a locked month refusing a change, reopen and re-lock, and "changed since locked".
- **Vitest:** the CSV builder and the form checks.
- **Playwright (headless, desktop and 375px):** the PRD §10 journey; a distributor and a signed-out visitor refused on every `/records` route; a receipt photo uploaded from the phone width.
- **Build check:** the portal and website builds contain no `br_` or `/records` code.
- **Test world:** `npm run db:fresh` adds a set of Phase 5 records across two months, one locked, with `expected` report figures checked by `check()`.

## 11. Build and release order

1. Docs agreed (this PR).
2. Database: migration, pgTAP, test world. Own branch, five-reviewer review, merge at 5/5 with CI green.
3. Admin screens and `get-record-file`, with Playwright. Own branch, review, merge.
4. Release with the next admin release; the bucket and its policies are checked by `npm run check:auth` (ARCHITECTURE §11.1).

## 12. Additions to the main architecture

Applied to `docs/ARCHITECTURE.md` in the build PR, with the owner's yes:
- §2 and §4.2: the admin gains **Business records** (`/records/*`).
- §5.3: rows for the `br_*` tables and `admin_br_*` views (admin only).
- §6.1: a **Phase 5 (business records)** line listing the tables.
- §8: the private `records` bucket and `get-record-file`.
- §12: the Phase 5 tests.
- §14: the decisions in §13 below.

## 13. Decisions

| Decision | Source |
|---|---|
| Phase 5 is business records: expenses, salaries, loans, machinery, delivery and logistics, other income, owner money; records and reports only | Owner, 6 December 2026 |
| Every admin can record and read them | Owner, 6 December 2026 |
| Sales count when the money arrives | Owner, 6 December 2026 |
| Machinery counted in full when paid | Owner, 6 December 2026 |
| Charis does not lend money | Owner, 6 December 2026 |
| The Phase 3 delivery charge is not counted | Owner, 6 December 2026 |
| Records from before launch allowed | Owner, 6 December 2026 |
| Months are locked and can be reopened with a reason | Owner, 6 December 2026 |
| No bank or cash balances; bills recorded when paid | Owner, 6 December 2026 |
| "Other" with a note in every group | Owner, 6 December 2026 |
| Payment method list adds POS to transfer, cash and cheque | Proposed (builder), for the owner to confirm |
| A corrected Phase 1 or Phase 3 payment still moves a locked month's sales, shown as "changed since locked" | Proposed (builder), for the owner to confirm |
