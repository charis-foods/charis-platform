# Business Records (Phase 5): Screen Design

**Draft v1** | 6 December 2026
**Read with:** `docs/phase-5/PRD.md` (requirements), `docs/phase-5/ARCHITECTURE.md` (how it is built), `docs/DESIGN.md` (verified fonts, colours, components: use only those values)

This describes each screen of the new **Business records** section in the staff admin. Clickable mockups: https://claude.ai/artifact/Xc82bhkFnzuQcxycN6FnzX (one page, ten screens; press Play on a screen marked interactive). A snapshot is saved in `docs/phase-5/mockups/`.

All names, amounts and dates in this document and the mockups are made-up examples.

---

## 1. Look and shared parts

- **Staff admin look** exactly as `docs/DESIGN.md` §8: yellow "CHARIS STAFF AREA: distributors can't see this" strip, brown bar with the logo on a white tile and the yellow "Staff admin" badge, `--surface-alt` page, white panels (1px `--border`, radius 40px, 24px padding, no shadow), Nunito throughout, field text 16px, 44px controls.
- **Menu.** The brown bar gains **Business records** after **Supermarkets**. The section has its own links in the side nav style of Settings (44px links, the chosen one cream with brown text; on phones a select above the page): Monthly report, Entries, Salaries, Loans, Reports, Months, Categories and payees.
- **Money** uses the shared formatter, right-aligned, tabular figures. The mockups leave out the kobo for reading.
- **Profit and loss are words, not only colour.** A profit is `--success` text with the word "Profit"; a loss is `--error` text with the word "Loss" (never a minus sign alone). Net cash says "More in than out" or "More out than in".
- **Where a figure comes from.** Figures read from orders and payouts carry a small `--text-body` label "from orders" or "from Supermarkets › Distributor payouts", so nobody looks for them in Entries.
- **Status badges** use only the `docs/DESIGN.md` status styles:

| Word | Style |
|---|---|
| Month: Open | Awaiting payment |
| Month: Locked | Delivered / Done (tick) |
| Month: Reopened | Payment under review (clock) |
| Entry: Voided | Cancelled (circle with ×); the row's amount is struck through and `--text-body` |
| Loan: Being repaid | Awaiting payment |
| Loan: Paid off | Payment confirmed |
| Staff: On the pay list | Payment confirmed |
| Staff: Left | Awaiting payment, with the month |

- **Confirmations** use the `docs/DESIGN.md` in-place two-step confirmation for: void an entry, void a loan, remove a receipt, lock a month, reopen a month. Voids and removals use the red final button. Saving an entry, a loan, a repayment or the salaries is guarded by the form itself, with no extra step, as recording an exact payment in Phase 1.
- **Reasons.** Edit, void, remove and reopen ask for a reason in a labelled field; the button stays enabled and an empty reason shows the error beside the field.
- **Stale save:** "Changed by … at …, reload" with the typed values listed, as in the other phases.
- **Phone width.** Every screen works at 375px with no sideways scrolling: forms are one column with full-width buttons; tables become cards at ≤649px (date and amount on top, then what, then payee).

## 2. Screens

### 2.1 Monthly report (`/records`), `Main.dc.html`
- Month select (defaults to the last full month), the month's status badge with who locked it and when, a two-button switch **Profit** / **Cash in and out**, and **Download CSV**.
- Three figure tiles. Profit: Income, Spending (expenses, payouts and loan interest), and Profit or Loss for the month, with a line naming any machinery bought that month. Cash: Money in, Money out, and the net.
- The table lists income, then each expense group with its total and its categories under it, then distributor payouts and loan interest, then the result. Every row is a link to the entries (or orders, or payouts) behind it.
- When sales or payouts changed after the month was locked, a waiting panel (`--charis-cream`, `--charis-gold` border) above the table says by how much and why (ARCHITECTURE §5).

### 2.2 Entries (`/records/entries`), `Entries.dc.html`
- Filters: search, month, kind, group or category, Show voided. Totals for what is shown: out and in.
- Columns: date, what (the note, with group › category under it), paid to or from, method, number of files, out, in. Voided rows show only when asked, with the Voided badge and the reason.
- **+ Record** and **Download CSV**. 25 rows, then "Show more".

### 2.3 Record an entry (`/records/entries/new`), `RecordEntry.dc.html`
- "What is it?" pills: Expense, Other income, Loan repayment, Owner money in, Owner money out. Salaries and new loans have their own screens, linked from the page's intro.
- Fields: date paid, amount, category (grouped, "Group › Category"; switched-off categories hidden), paid to or received from (pick or type a new payee), method pills (Cash, Transfer, POS, Cheque), reference, note, receipts (up to 3).
- A Loan repayment shows the loan (with what is still owed) and the interest part instead of category and payee.
- Choosing an **Other** category makes the note required and says so beside it.
- A date in a locked month is refused on save with the month named and a link to Months.

### 2.4 One entry (`/records/entries/:id`), `EntryDetail.dc.html`
- The details, the note, the receipts (each opens through `get-record-file`), then **Edit** and **Void**.
- Void opens a reason field, then the in-place confirmation "Void ₦X for …?" with the red "Yes, void it".
- History lists every version, newest first, with who, when, what changed and the reason.

### 2.5 Salaries (`/records/salaries`), `Salaries.dc.html`
- **Record salaries paid:** salary month, date paid, method, then one row per active person: tick, name and role, usual pay, amount paid (filled with the usual pay), note. The total and the count follow the ticks. "Save N salary entries".
- **Pay list:** person, role, started, usual pay, status, Edit; **+ Add a person**. Someone who left stays listed as "Left" with the month.

### 2.6 Loans (`/records/loans`), `Loans.dc.html`
- All loans with received, repaid, interest paid, still owed and status, and the total still owed.
- One loan: its terms and files, four tiles (received, paid off the loan, interest paid, still owed in the waiting style), and its repayments with the running "still owed after".
- **+ Record a loan** (lender, date received, amount, method, terms, files) and **+ Record a repayment** (the entry form with the loan chosen).

### 2.7 Reports (`/records/reports/*`), `Reports.dc.html`
- **Year at a glance:** each month's income, spending, profit or loss, the year so far, and the month's status; months before records start say so in one row.
- **Spending by category:** a date range, then each category highest first with a bar, the amount and the share. Bars are `--charis-brown` on `--border-soft`, decorative (`aria-hidden`), with the figure always beside them.
- **Machinery bought:** each machinery entry in the year, with the total.
- Each has **Download CSV**.

### 2.8 Months (`/records/months`), `Months.dc.html`
- One row per month, newest first: name, status badge, who and when, the last reopen and its reason, and the button (**Lock**, **Reopen**, or **Lock again**).
- Lock: in-place confirmation. Reopen: a reason, then the in-place confirmation.
- A locked month whose sales or payouts changed since shows the waiting panel with the amount and a link to its report.

### 2.9 On a phone, `PhoneRecord.dc.html`
- The section links become a select above the page. The entry form is one column, full-width buttons, and the receipt button opens the camera ("Take a photo or add a file").

### 2.10 Categories and payees (`/records/settings`), `Categories.dc.html`
- Two tabs: **Categories** and **Payees**.
- **Categories:** add a category to a group (a name already in that group is refused beside the field); each group lists its categories with their number of entries, an On or Switched off badge, **Rename** and **Switch off** (or **Switch on**). Each group's **Other** is always on and says it needs a note. Nothing is deleted.
- **Payees:** add a payee (name and kind: supplier, lender, other; a name already used is refused); each payee shows its kind, number of entries and what was paid to it this year, with **Rename** and **Switch off**. Staff are added on Salaries, and a payee can also be added while recording an entry.

## 3. Words

| Place | Words |
|---|---|
| Refused, locked month | "{Month} is locked. Reopen it on Months to change entries dated in it." |
| Refused, future date | "The date can't be after today." |
| Refused, repayment too large | "This would take the loan below ₦0. Still owed: ₦X." |
| Refused, second salary | "{Name} already has a salary for {month} (₦X on {date}). Record another?" with Yes and No |
| Other with no note | "Say what this was. \"Other\" always needs a note." |
| Empty month | "Nothing recorded for {month} yet." |
| Report error | "The report couldn't load. Try again." (never ₦0) |
