# Business Records (Phase 5): Screen Design

**Draft v23** | 6 December 2026 (v23: review round 23 of PR #52: a voided loan's page, the Send it again button, switched-off payees on edit, no future salary month; v22: review round 22 of PR #52: the loan fee hint; v21: review round 21 of PR #52: the salary link filter, Save blocked by a refused file, the staff lender words; v20: review round 20 of PR #52: figure lists, salary month chip, staff not lenders, empty and key words; v19: review round 19 of PR #52: the second-salary buttons, the lock success words; v18: review round 18 of PR #52: what a row says with no note, the locked lender field; v17: review round 16 of PR #52: an unanswered request reopens as it was, missing files on open, interest part required, method on Edit loan, void and record again pointers; v16: review round 15 of PR #52: the payouts help line covers all three by-hand cases, the Months CSV; v15: review round 14 of PR #52: a new loan's status; v14: review round 13 of PR #52: locked loans keep the repayment button, misdirected payouts; v13: review round 12 of PR #52: the salary sheet by month, loans with only voided repayments, words; v12: review round 11 of PR #52: voided rows and totals, defaults, wording; v11: review round 10 of PR #52: payee money in and out, receipt changes in the history, mockup hints; v10: review round 9 of PR #52: Entries totals of every matching row, the changed-since panel on reopened months, loans that can take a repayment, shares to one decimal, staff dates, words; v9: review round 8 of PR #52: edit fields by kind, new payees and lenders on edit, report links for loan lines, the salary-month panel, more words; v8: review round 7 of PR #52: the sales and payouts lists, the Counted column, staff payees read-only, history on loans, staff, payees and categories, locked words for new records, more words; v7: review round 6 of PR #52: CSV lists, edits keeping a switched-off category, words for new records in a locked month, the principal tile; v6: review round 5 of PR #52: voided records read-only, Lock again confirmed, the locked message on choosing a date, Save waits for uploads, phone screens keep every control, method starts empty, saved messages, payee kind change, more words; v5: review round 4 of PR #52: owner money form, typed payee suggestions, possible duplicate, row highlight colour; v4: review round 3 of PR #52: Record a repayment stays available, files on the loan page, the Loans CSV, phone cards for machinery and the pay list at 375px, the Phase 1 HEIC words, the payee kind, one row per month, buttons disabled while sending; v3: review round 2 of PR #52: the docs/DESIGN.md receipt picker, removed and missing receipts, locked loans, every editable field, salary ticks starting empty, both salary months, phone versions of every screen, decimal money fields, new payees, words; v2: the five-reviewer review of PR #52 and the owner's answers of 6 December 2026: the edit screen, every reopen listed, locked-month messages, reasons checked before the confirmation, already-paid salaries, the staff and loan forms, removing a receipt, phone cards, native date fields, receipts from camera, photos or files, the `docs/DESIGN.md` button, tab, confirmation and title styles)
**Read with:** `docs/phase-5/PRD.md` (requirements), `docs/phase-5/ARCHITECTURE.md` (how it is built), `docs/DESIGN.md` (verified fonts, colours, components: use only those values)

This describes each screen of the new **Business records** section in the staff admin. Clickable mockups: https://claude.ai/artifact/Xc82bhkFnzuQcxycN6FnzX (one page, twelve screens; press Play on a screen marked interactive). A snapshot is saved in `docs/phase-5/mockups/`. Where the mockups and this document differ, this document and `docs/DESIGN.md` win.

All names, amounts and dates in this document and the mockups are made-up examples.

---

## 1. Look and shared parts

- **Staff admin look** exactly as `docs/DESIGN.md` §8: yellow "CHARIS STAFF AREA: distributors can't see this" strip, brown bar with the logo on a white tile and the yellow "Staff admin" badge, `--surface-alt` page, white panels (1px `--border`, radius 40px, 24px padding, no shadow), Nunito throughout, page titles 34px 900 (28px on phone screens), field text 16px, 44px controls.
- **Components** from `docs/DESIGN.md` §4: the standard button (radius 15px, 600; secondary and destructive styles), tabs and filters as 44px pills with the chosen one brown with white text, tables with 13px 700 headings, native date fields with the Lagos limits (no date after today), native checkboxes and selects.
- **Menu.** The brown bar gains **Business records** after **Supermarkets**. The section has its own links in the side nav style of Settings (44px links, the chosen one cream with brown text; on phones a select above the page): Monthly report, Entries, Salaries, Loans, Reports, Months, Categories and payees.
- **Money** uses the shared formatter (`packages/shared/lib/money.ts`), so amounts show kobo ("₦95,000.00"), right-aligned in tables, tabular figures. Money fields are text fields with `inputmode="decimal"` and "(₦)" in the label. The CSV uses the same amounts.
- **Profit and loss are words, not only colour.** A profit is `--success` text with the word "Profit"; a loss is `--error` text with the word "Loss". Net cash says "More in than out" or "More out than in".
- **Where a figure comes from.** Figures read from orders and payouts carry a small `--text-body` label "from orders" or "from Supermarkets › Distributor payouts", so nobody looks for them in Entries.
- **Status badges** use only the `docs/DESIGN.md` status styles:

| Word | Style |
|---|---|
| Month: Open | Awaiting payment |
| Month: Locked | Delivered / Done (tick) |
| Month: Reopened | Payment under review (clock) |
| Entry or loan: Voided | Cancelled (circle with ×); the row's amount is struck through and `--text-body` |
| Loan: Not repaid yet (no repayment not voided) | Awaiting payment |
| Loan: Being repaid | Awaiting payment |
| Loan: Paid off | Payment confirmed |
| Staff: On the pay list | Payment confirmed |
| Staff: Left | Awaiting payment, with the month |
| Category or payee: On | Payment confirmed |
| Category or payee: Switched off | Awaiting payment |

- **Confirmations** (to be added to `docs/DESIGN.md` §4 and §9 in the build PR, under the owner's build mandate of 6 December 2026; until then this list is the rule for Phase 5) use the `docs/DESIGN.md` in-place two-step confirmation (cream panel, radius 15px, the action named on the button, "Go back") for: void an entry, void a loan, remove a receipt, lock a month (the first time and "Lock again"), reopen a month, and record another salary for someone already paid (its buttons are "Yes, record another" and "No, untick" instead of "Go back", §2.5). Destructive ones (void, remove) use the destructive button. Saving an entry, a loan, a repayment, an edit or the salaries is guarded by the form itself, with no extra step.
- **Reasons.** Edit, void, remove, reopen and a staff pay change ask for a reason in a labelled field. The button stays enabled; pressing it with the reason empty shows "Say why. A reason is needed." beside the field and does not move to the confirmation.
- **Voided records** are read-only: Edit, Void, Remove and the picker are disabled (shown, never hidden), with "Voided. Record it again to change it or add a receipt."
- **Locked months.** A saved record dated in a locked month (an entry, a salary, a loan or a repayment) shows the cream waiting panel "{Month} is locked. Reopen it on Months to change this entry or its receipts." ("this loan" for a loan) with a link to Months, and its Edit, Void and Remove buttons and the receipt picker are disabled (on a loan, "+ Record a repayment" stays available for a date in an open month, §2.6) (shown, never hidden) before anything is typed. On a new entry, salary, loan or repayment the panel appears as soon as a date (or salary month) in a locked month is chosen, with the §3 "New record dated in a locked month" words (salaries: "Refused, salary in a locked month"), and Save is disabled until the date is changed. A save that still meets a lock gets the same words. A salary needs both its salary month and its paid month open (owner, 6 December 2026).
- **Row highlight.** A chosen or hovered row uses `--charis-cream`; no other tint is added.
- **Phone forms.** Every form not drawn at phone width (record a loan, edit an entry or loan, record a repayment, the staff form) follows `PhoneRecord.dc.html`: one column, full-width fields and buttons; the build's 375px Playwright run checks each.
- **Sending.** Every button that saves is disabled while its request is sent, and a repeat of the same request returns the first result. Save entry, Save loan and Save salaries also stay disabled while any receipt is Waiting or Uploading, with "Wait for the receipts to upload.", and while any receipt row shows an error, with "Remove the file that couldn't be added, or choose another." beside the button. When a form opens and finds an earlier request that got no answer, it shows that request's values with one button, **Send it again**; it never sends new values under the old request.
- **Saved.** After a save the admin stays on the record (a new entry or loan opens its page) and sees the `docs/DESIGN.md` "Saved." panel naming what was saved: "Saved: ₦X, {what}, {date}." For a salary batch, "Saved: N salaries, total ₦X." For a lock or a reopen, the panel in §2.8.
- **Method** starts empty on every form (no pre-chosen Cash or Transfer); the admin picks it.
- **Stale save:** "Changed by {name} at {time}. Reload to see it." in the error panel above the buttons, with the typed values kept (PRD AC-52.2).
- **Files.** The `docs/DESIGN.md` §4 **Receipt picker**: a real file input under the dashed box (`2px --text-body`, `--charis-cream-soft`, radius 20px) reading "Choose files or take a photo", with the focus ring on `:focus-within`, accepting `image/jpeg,image/png,application/pdf` with no `capture` (a phone offers the camera, photos and files); then one row per file with name, size, a state in words (Waiting, "Uploading…", Uploaded, or the error) and Remove. Up to 3 per entry or loan, 10 MB each; a HEIC photo gets the Phase 1 message: "{file} couldn't be added. Use PDF, JPG or PNG. On an iPhone, take a screenshot of the receipt and choose that." On a saved entry, a removed file leaves the list (the history names it); a file whose object is missing (the page learns this from the server when it opens) shows "File missing" in `--error` with Remove (reason needed), which frees its place. A record saved without its receipt shows the error panel "Receipt not saved. Add it again." above the picker.
- **Phone width.** Every screen works at 375px with no sideways scrolling and keeps every control of the desktop screen: the month select, search, filters, Show voided, Download CSV, the source labels ("from orders"), the "changed since locked" panel and the reopen line. The phone drawings are layout samples, not every state. Forms are one column with full-width buttons. At 649px and below, every table becomes cards and the `overflow-x` box is not used: the date and amount on top, then what, then the category and payee; report groups become one card each (`PhoneLists.dc.html`); the salary sheet becomes one card per person with the tick, name, usual pay, amount and note; categories, payees, months, one entry, one loan, the category bars, the machinery list (date, what, category, bought from, cost) and the pay list (name, role, started, usual pay, status, Edit) are drawn in `PhoneMore.dc.html`. Phone mockups are drawn at 375px.

## 2. Screens

### 2.1 Monthly report (`/records`), `Main.dc.html`
- Opens on the last full month. Month select, the month's status badge with who locked it and when, a two-button switch **Profit** / **Cash in and out**, and **Download CSV**.
- Three figure tiles. Profit: Income, Spending (expenses, payouts and loan interest), and Profit or Loss for the month, with a line naming any machinery bought that month. Cash: Money in, Money out, and the net.
- The table lists income, then each expense group with its total and its categories under it, then distributor payouts (with any payout voided as "got this money" named) and loan interest, then the result. Every row is a link to the records behind it: entries, payments received and refunds, or payouts.
- The Loan interest and Loan repayments rows open Entries filtered to loan repayments for the month, with the Counted column showing the interest part or the whole repayment.
- When sales or payouts changed after the month was locked, a waiting panel above the table says by how much, with a link to the sales or payouts list (§2.11). If the month was ever reopened, a line says when it was last reopened and why, with a link to Months.

### 2.2 Entries (`/records/entries`), `Entries.dc.html`
- Filters: search, month (starting on the current month), kind (including Loan received), group or category, Show voided. A list opened from a report figure shows the figure's filter as a removable chip and has no Show voided (it never holds voided rows); a list opened from a salary save filters only by kind Salary and that salary month (no paid-month filter), shown as removable chips. A voided row, when shown, is struck through and counts ₦0.00 in every total. Totals of out and in cover every row the filters match (not only the rows on screen), the same as the CSV; opened from a report figure, the total equals that figure.
- Columns: date, what (the note; with no note, the kind name: "Expense", "Salary, {month}", "Loan repayment", "Loan received", "Other income", "Owner money in" or "Owner money out"; with group › category, the person or the lender under it; a note is optional except on Other categories), paid to or from, method, number of files, out, in. Voided rows show only when asked, with the Voided badge and the reason.
- **+ Record** and **Download CSV**. 25 rows, then "Show more". On phones, cards.
- Opened from a report figure, the list shows a **Counted** column (for the loan interest line, the interest part) and its total, which equals the figure; the CSV includes it.

### 2.3 Record an entry (`/records/entries/new`), `RecordEntry.dc.html`
- "What is it?" pills: Expense, Other income, Loan repayment, Owner money in, Owner money out. Salaries and new loans have their own screens, linked from the page's intro.
- Fields: date paid (native date, up to today), amount (`inputmode="decimal"`), category (grouped, "Group › Category"; switched-off categories and Salaries and wages are not offered), paid to or received from (pick, or type a new name, which is created with the entry, so a retry never refuses it), method pills (Cash, Transfer, POS, Cheque), reference, note, receipts.
- Owner money in and out show no category and no payee field, with the line "Owner money has no category. It shows in the cash view only."
- Typing a payee lists the existing names that start with or contain the text, to pick; a new name is added with the entry.
- If the database answers "possible duplicate", the panel lists the matching entry (date, amount, payee, who recorded it) with a link, and a tick "This is a different payment"; Save then records it.
- A Loan repayment shows the loan (with what is still owed; voided loans are not offered) and the interest part (required, `inputmode="decimal"`, starts empty) instead of category and payee.
- Choosing an **Other** category makes the note required and says so beside it.
- As soon as a date in a locked month is chosen, the locked panel shows and Save is disabled (§1).

### 2.4 One entry (`/records/entries/:id`), `EntryDetail.dc.html`
- The heading is the note, or with no note the same kind name as the Entries row. The details, the note, the receipts (each opens through `get-record-file`; a missing one says "File missing"), then **Edit** and **Void**.
- **Edit** (`/records/entries/:id/edit`) shows the editable fields of the kind, each with its old value under it ("Was ₦59,000.00"): expense and other income: date, amount, category, paid to or received from (pick, or type a new name), method, reference, note; loan repayment: date, amount, interest part, method, reference, note, with the loan as fixed text ("To change the loan, void this and record it again."); salary: date, amount, method, note, with the person, the month and "Salaries and wages" as fixed text ("To change the person or month, void this and record it again."); owner money: date, amount, method, reference, note. The edit also shows the kind as fixed text ("What kind it is can't change: Expense. To change it, void this entry and record it again."), and "Why are you changing it? (needed)". Save adds a version to the history.
- **Void** opens a reason field, then the confirmation "Void ₦X for …?" with "Yes, void it" and "Go back". The page says a void cannot be undone and the entry must be recorded again.
- **Remove** on a receipt opens a reason field, then the confirmation. The removed file is listed in the history.
- In a locked month the locked panel shows and Edit, Void, Remove and the picker are disabled. A salary whose salary month or paid month is locked shows the panel naming the locked month.
- A loan's "Loan received" entry has no Edit or Void here; its page says "Change this on the loan" with a link to it.
- History lists every version and every receipt change, newest first, with who, when, what changed and the reason.

### 2.5 Salaries (`/records/salaries`), `Salaries.dc.html`
- **Record salaries paid:** salary month, date paid, method, then one row per person on that month's sheet (from the month they start to the month they leave, PRD §5.3): tick, name and role, usual pay, amount paid (filled with the usual pay), note. Every tick starts empty (`docs/DESIGN.md` §4) and "Save N salary entries" is disabled with "Tick who was paid" until someone is ticked. Someone already paid for that month shows "Already paid ₦X on {date}" under their name; ticking them opens the confirmation "{Name} already has a salary for {month} (₦X on {date}). Record another?" with "Yes, record another" and "No, untick". The total and the count follow the ticks. "Save N salary entries".
- **Pay list:** person, role, started, usual pay, status, Edit; **+ Add a person**. The staff form has name, role, usual monthly pay, started (month), left (month, empty if still working), and, only when the pay is changed, "Why change the pay?". Someone who left stays listed as "Left" with the month.

### 2.6 Loans (`/records/loans`), `Loans.dc.html`
- All loans with received, repaid, interest paid, still owed and status, and the total still owed.
- **+ Record a loan:** lender (pick or type; staff payees are left out of the picker), date received, amount borrowed (hint: "If the lender kept a fee, type the full amount borrowed and record the fee as an expense, Bank charges, the same day."), method, interest and terms, agreement files.
- One loan: its terms and files, four tiles (Received, Principal repaid, Interest paid, Still owed in the waiting style), and its repayments with the running "still owed after". Its four tiles are Received, Principal repaid (so it is not read as the Paid off status), Interest paid and Still owed. Every loan that is not voided is offered in the repayment picker; on a paid-off loan only an interest-only repayment can be saved. A loan dated in a locked month shows the locked panel with Edit loan and Void loan disabled; "+ Record a repayment" stays available, because a repayment counts in its own month ("Repayments dated in an open month can still be recorded."). The loan page has the same file list, picker, "File missing" and Remove (with a reason and the locked-month rule) as an entry. The loans list has **Download CSV**. **Edit loan** (lender picked or typed new, shown disabled with "This loan has repayments, so its lender can't change. Void its repayments first." while it has repayments not voided; date, amount, method, terms; with a reason; the amount cannot go below the principal repaid; no date after today), **Void loan** (reason, then confirmation; refused with "This loan has repayments, so it can't be voided. Void its repayments first, then the loan." while it has repayments that are not voided) and **+ Record a repayment** (the entry form with the loan chosen).
- A voided loan shows the Voided badge, ₦0.00 still owed, and "+ Record a repayment" disabled with "This loan was voided. Pick another loan or record it as an expense." beside it.

### 2.7 Reports (`/records/reports`), `Reports.dc.html`
- **Year at a glance:** each month's income, spending, profit or loss, the year so far, and the month's status; months before records start say so in one row.
- **Spending by category:** a date range (native dates, starting on the last full month), then every category highest first (no collapsed "more" row) with a bar, the amount and its share of total expenses to one decimal place (41.3%). Bars are `--charis-brown` on `--border-soft`, decorative (`aria-hidden`), with the figure always beside them.
- **Machinery bought:** each machinery entry in the year, with the total.
- Each has **Download CSV**. On phones, the year shows one card per month.

### 2.8 Months (`/records/months`), `Months.dc.html`
- One row per month, newest first (never two months in one row): name, status badge, who and when, the button (**Lock**, **Reopen**, or **Lock again**), and the month's full list of lock and reopen events, each with date, who and, for a reopen, the reason. A month reopened before shows "Reopened N times: show all", which opens the list (PRD AC-55.1).
- **Download CSV** of the Months list (every month, status, who and when, every reopen). After each lock or reopen, the success panel says "Saved. November 2026 is locked. Download the Months CSV and keep it with your records." (or "is reopened") That copy, kept outside the system, is what a restore from backup uses to lock the right months again.
- Lock: the in-place confirmation. Reopen: a reason, then the in-place confirmation.
- A month that has been locked, whether locked now or reopened, shows the waiting panel when its sales or payouts changed since the last lock, with the amount and a link; locking it again clears it.

### 2.9 On a phone, `PhoneRecord.dc.html`, `PhoneLists.dc.html` and `PhoneMore.dc.html`
- The section links become a select above the page.
- The entry form is one column with full-width buttons; the receipt control offers the camera, photos or files.
- The monthly report (profit and cash), entries, loans and the year view show as cards, each card a link to what is behind it (`PhoneLists`).
- The salary sheet, one entry, one loan, months, categories and payees, and the category bars are drawn at phone width in `PhoneMore`.

### 2.10 Categories and payees (`/records/settings`), `Categories.dc.html`
- Two tabs: **Categories** and **Payees**.
- **Categories:** add a category to a group (a name already in that group is refused beside the field); each group lists its categories with their number of entries, an On or Switched off badge, **Rename** and **Switch off** (or **Switch on**). System categories (each group's **Other**, and People › **Salaries and wages**) can be renamed but say "Always on". Loan interest is not a category. Nothing is deleted.
- **Payees:** staff payees are listed read-only with "Managed on Salaries" (no Rename, Change kind or Switch off). Add a payee (name and kind: supplier, lender or other, starting on Supplier; a name already used is refused); each payee shows its kind, number of entries, and this year's money out to it and money in from it (two figures), with **Rename**, **Change kind** (Supplier, Lender, Other) and **Switch off**. Staff are added on Salaries, and a payee can also be added while recording an entry.
- Every change is kept with who, when, before and after, and each category and payee row has a **History** link listing them. The loan page and each pay-list row have the same History list.

### 2.11 Sales and payouts behind a figure (`/records/sales`, `/records/payouts`)
- Opened from a sales or payouts figure on the monthly report. Sales: each Phase 1 credit and refund (distributor orders) or Phase 3 payment and refund (supermarket orders) in the month, with date, order or account, amount, a refund shown as minus, and a link to the order. Payouts: each payout, with distributor, date and amount, and each payout voided as "got this money" marked so, with its counted lines.
- A Counted total that equals the figure, **Download CSV**, and phone cards.
- The "changed since locked" panel gives only the amount and links here; the reason for a change is on the order or payout itself.
- The payouts list has a help line: "Some money isn't counted here. A payout voided as 'did not get this money' that went to someone else, or a share settled outside the site that you paid: record it as an expense (Running the business, Other). Money you get back, or an adjustment a distributor paid back outside the site: record it as other income (Other)."

## 3. Words

| Place | Words |
|---|---|
| Refused, locked month | "{Month} is locked. Reopen it on Months to change this entry or its receipts." |
| Refused, future date | "The date can't be after today." |
| Refused, repayment too large | "This would take the loan below ₦0.00. Still owed: ₦X." |
| Refused, loan amount below repaid | "The amount can't be less than ₦X already repaid." |
| Refused, repayment on a voided loan | "This loan was voided. Pick another loan or record it as an expense." |
| Refused, loan dated after today | "The date can't be after today." |
| Refused, salary in a locked month | "{Month} is locked. Reopen it on Months to record this salary." (whichever of the two months is locked) |
| Refused, nothing ticked | "Tick who was paid." |
| Refused, empty or zero amount | "Type the amount, above ₦0.00." |
| Possible duplicate entry | "This looks like a payment already recorded:" then the match, and the tick "This is a different payment" |
| Typed payee switched off | "{name} is switched off. Switch it on in Categories and payees, or pick another." |
| Refused, interest above the repayment | "The interest part can't be more than the amount paid." |
| Refused, interest part blank | "Type the interest part. Type 0.00 if there is none." |
| Unanswered request found when a form opens | "We didn't hear back about this one. Send it again to check." |
| Refused, report dates | "The 'From' date must be on or before the 'To' date." |
| Refused, text too long (the field also has a matching `maxlength`) | "Keep it to {N} characters." beside the field: reference 60; note, reason and a salary line's note 500; loan terms 1000; payee, lender and staff name 120; category name and role 80 |
| Refused, a fourth file | "Up to 3 files. Remove one to add another." |
| Changing to a switched-off category | "{category} is switched off. Pick another, or switch it on in Categories and payees." (Edit keeps the entry's own category in the select, and the entry's own payee in its field, each marked "switched off", and saves other changes with it.) |
| New record dated in a locked month | "{Month} is locked. Reopen it on Months to record anything dated in it." |
| Refused, repayment before the loan | "The repayment can't be dated before the loan was received ({date})." |
| Refused, voided record | "Voided. Record it again to change it or add a receipt." |
| Refused, duplicate category or payee | "\"{name}\" is already there." |
| Refused, file too big | "{file} couldn't be added. Use a file up to 10 MB." |
| Refused, wrong type (HEIC and others) | "{file} couldn't be added. Use PDF, JPG or PNG. On an iPhone, take a screenshot of the receipt and choose that." |
| Refused, loan with repayments not voided | "This loan has repayments, so it can't be voided. Void its repayments first, then the loan." |
| Second salary | "{Name} already has a salary for {month} (₦X on {date}). Record another?" with "Yes, record another" and "No, untick" |
| Other with no note | "Say what this was. \"Other\" always needs a note." |
| Empty reason | "Say why. A reason is needed." |
| Stale save | "Changed by {name} at {time}. Reload to see it." |
| Receipt upload failed | "Receipt not saved. Add it again." |
| Receipt object missing | "File missing" |
| Profit or loss of ₦0.00 | "Broke even: ₦0.00" (and "In equals out: ₦0.00" for net cash) |
| Refused, loan date after its first repayment | "The loan date can't be after its first repayment ({date})." |
| Refused, staff dates would drop a paid month | "{Name} has a salary for {month}. Keep that month inside their dates." |
| Refused, locking a future month | "Only this month or an earlier one can be locked." |
| Refused, staff name already a payee | "{Name} is already a payee. Rename that payee first, or pick a different name." |
| Refused, missing method | "Pick how it was paid." |
| Refused, missing date | "Pick a date." |
| Refused, missing category | "Pick a category." |
| Refused, left before started | "The left month can't be before the started month." |
| Refused, switched-off payee | "{name} is switched off. Switch it on in Categories and payees, or pick another." |
| Refused, empty name | "Type a name." |
| Refused, lender change with repayments not voided | "This loan has repayments, so its lender can't change. Void its repayments first." |
| Refused, person not on that month's sheet | "{Name} isn't on the pay list for {month}. Check their started and left months." |
| Counts in buttons and messages | "1 salary entry", "2 salary entries"; "Saved: 1 salary", "Saved: 2 salaries" |
| Refused, salary month after this month | "Pick this month or an earlier one." |
| Empty month | "Nothing recorded for {month} yet." |
| Empty list (a filter matches nothing) | "Nothing matches these filters." |
| Request key used by another window | "This was already sent from another window. Reload to see it." |
| Refused, staff member as lender | "{name} is staff (managed on Salaries), so they can't be a lender. Pick or type another lender." |
| Report error | "The report couldn't load. Try again." (never ₦0.00) |
