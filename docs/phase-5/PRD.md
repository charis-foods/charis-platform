# Charis Business Records: Phase 5

**Product Requirements Document** | Draft v20 | 6 December 2026 (v20: review round 23 of PR #52: loan amount wording; v19: review round 22 of PR #52: loan fees, costs the owner paid; v18: review round 19 of PR #52: which entries have a category and a note, Reopened; v17: review round 15 of PR #52: the Months CSV; v16: review round 14 of PR #52: payee optional, category for shares paid outside; v15: review round 13 of PR #52: a misdirected payout, AC-50.3; v14: review round 12 of PR #52: the CSV lists named; v13: review round 11 of PR #52: a loan's lender, wording; v12: review round 10 of PR #52: money a distributor pays back outside the site; v11: review round 9 of PR #52: goods bought on credit are not a loan; v10: review round 8 of PR #52: the main-doc lines approved by the owner's build instruction; v9: review round 7 of PR #52: the year figures defined; v8: review round 6 of PR #52: one duplicate rule, which lists download, CSV of every matching row; v7: review round 5 of PR #52: the locked message as soon as a locked date is chosen, the duplicate match; v6: review round 4 of PR #52: owner money has no category or payee, a possible-duplicate warning, typed payees suggested, the reason rule in §9; v5: review round 3 of PR #52: salaries counted in the month paid, a salary's person and month fixed, voided loans owe nothing, the Loans CSV, the outcome wording, §1, §5, §6; v4: review round 2 of PR #52 and the owner's answer of 6 December 2026 that a salary needs both its months open (D6); "got this money" payouts counted by their real amount; repayments refused on a voided loan; the pay list includes the start and leaving months; salary ticks start empty; loans not dated after today; builder choices marked as such; the share of expenses; the CSV sign, §5, §6, §7, §11; v3: the five-reviewer review of PR #52 and the owner's answers of 6 December 2026: every Proposed rule accepted, payouts voided as "got this money" counted, locked months covering every record, system categories, the edit screen, every reopen shown, §5, §6, §7, §11; v2: the owner's answers to §11, 6 December 2026: every admin, cash basis, machinery counted when paid, no lending, no automatic delivery charge, past records, locked months that can be reopened, no bank balances, bills recorded when paid, "Other" for anything missing)
**Read with:** `docs/PRD.md` (Phase 1), `docs/phase-3/PRD.md` (supermarket orders and payouts), `docs/ARCHITECTURE.md`, `docs/DESIGN.md`

**Decision** marks something the owner has agreed. On 6 December 2026 the owner accepted every rule this document first wrote as Proposed (review of PR #52, D1), and later said "just build and merge". Every rule here is decided by the owner except those marked **Builder choice**, which the owner can change. The owner's answers are collected in §11.

---

## 1. Product objective

Give Charis one place to record every naira that goes out of the business, and every naira that comes in other than sales, so the owner can see each month's spending, income and profit from the admin.

**Decisions (owner, 6 December 2026):**
- This is Phase 5.
- Only an admin can record these entries and see these reports.
- It covers everything Charis spends money on: expenses, salaries, loans, machinery, delivery fees, logistics, "all you will need for recording".
- It is for **records and reports**: monthly spending, expenses, and profit. Money still moves outside the site, as in Phase 3. The site never pays anyone.

**Outcome:** at the end of each month the owner opens the monthly report and sees money in, money out by category and profit, and the Loans page shows what Charis still owes, with no spreadsheet kept on the side.

## 2. Words used in this document

| Word | Meaning |
|---|---|
| **Entry** | One record of money that went out or came in, on a date, with an amount and, for expenses and other income, a category. |
| **Expense** | Money spent running the business: ingredients, packaging, salaries, fuel, delivery, rent, power, repairs and so on. |
| **Category** | The kind of expense or income, chosen from a list the admin keeps (§5.2). |
| **Payee** | Who was paid or who paid: a supplier, a staff member, a lender, a landlord. Kept as a list so the same name is not typed many ways. |
| **Sales income** | Money received for goods: distributor order payments (Phase 1) and supermarket payments (Phase 3), less refunds. Already in the system, never typed again. |
| **Other income** | Money in that is not sales and not a loan: for example selling an old machine, or a grant. |
| **Loan** | Money Charis borrowed, recorded once with the lender and the amount borrowed (the amount received, or the full amount when the lender kept a fee, §5.4). |
| **Loan repayment** | Money paid back on a loan, split into the part that reduces the loan (**principal**) and the cost of borrowing (**interest**). |
| **Owner money** | Money the owner puts into the business, or takes out, that is not a loan or a salary. |
| **Machinery** | Equipment Charis buys (machines, generators, vehicles, freezers). Recorded as an expense in the month it is paid for (§5.5). |
| **Profit** | Sales income + other income, less expenses (machinery included), less distributor payouts, less loan interest (§6). |

## 3. Scope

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
| Distributor payouts | Counted automatically from Phase 3 payouts (§6.3) | |
| Bank accounts | The method only (transfer, cash, cheque, POS) | Balances per bank account, matching bank statements |

Out of scope: tax filing, VAT, audited accounts, supplier bills not yet paid (**Decision**, owner, 6 December 2026: recorded when paid), money Charis lends out (**Decision**, owner, 6 December 2026: Charis does not lend money), bank and cash balances (**Decision**, owner, 6 December 2026: not now), undoing a void (**Decision**, owner, 6 December 2026: record it again), and anything a distributor, supermarket or the public can see.

## 4. Roles and permissions

**Decision (owner, 6 December 2026):** "for now our admin is still our staff. we can change later". Every admin (the one staff role, ARCHITECTURE §5.2) can record and see business records and reports. No extra permission is added in this phase. If a separate staff role is added later, business records stay with admins.

| Capability | Distributor | Public | Admin |
|---|---|---|---|
| See or record expenses, income, loans, salaries | No | No | Yes |
| See the reports | No | No | Yes |

Permissions are enforced by the database on every request (`is_admin()`); hiding the menu is not security.

## 5. Core rules

### 5.1 Entries

- Each entry has: date paid (or received), amount in naira and kobo (above zero), direction (out or in), category (expense and other income only; none for owner money, loan repayments or a loan received), payee (optional), method (transfer, cash, cheque, POS), reference (optional), note (optional, except needed under any Other category), and up to 3 receipt files (photo or PDF).
- **Decision (owner, 6 December 2026):** records must be editable when a mistake is made. An admin can edit any field of an entry except what kind it is, with a reason, or void it with a reason. To change the kind, the loan a repayment belongs to, or the person and month of a salary (builder choice), void it and record it again. A loan's "loan received" entry is changed only through the loan. Every version is kept with who, when, what changed and why. Nothing is deleted. A void cannot be undone; the entry is recorded again (owner, 6 December 2026).
- **Decision (owner, 6 December 2026):** records from before launch can be entered. An entry can be dated in the past, but not after today (Lagos date).
- **Decision (owner, 6 December 2026):** a month is **locked** once it is checked, and "you can still go back". A locked month refuses every change dated in it: new entries, edits, voids, salaries, loans, repayments, and adding or removing receipts. **Decision (owner, 6 December 2026, D6):** a salary needs both the month it is for and the month it was paid open. To change it, an admin **reopens** it with a reason, makes the change and locks it again. Every lock and every reopen is recorded and shown (AC-55.1).
- **Decision (owner, 6 December 2026):** sales and distributor payouts belong to the order and payout screens, so a later correction there still changes a locked month's figures. The report then says so, with the amount (§6.3).

### 5.2 Categories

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
- **Salaries and wages** is used only by salary entries (§5.3), so its total always matches the salaries recorded.
- **Loan interest is not a category** (builder choice, review of PR #52, round 1). It is worked out from loan repayments (§5.4) and shown as its own line in the report, so it can never be counted twice.

### 5.3 Salaries

- The admin keeps a **staff pay list**: name, role, usual monthly pay, start date, and the month they left (if they left). This is not a sign-in account. A person is on a month's list from the month they start to the month they leave, both included, so a last part-month can be paid.
- **Decision (owner, 6 December 2026):** "Record salaries" shows every person on the pay list with their usual pay pre-filled. Every tick starts empty. The admin changes any amount (a bonus, a deduction, a part month), ticks who was paid, and saves; Save stays off until someone is ticked. Each ticked person becomes one entry in People › Salaries and wages.
- A person already paid for that month shows "Already paid ₦X on {date}" and starts unticked. Ticking them again asks "Record another?" for that person (for example a bonus or arrears). A voided salary does not count as paid.
- No automatic monthly entries: nothing is recorded until the admin saves it, because the site only records money that has moved.

### 5.4 Loans

- A **loan** has: lender, date received, amount (the amount received, or the full amount borrowed when the lender kept a fee, below), method, interest note (rate and terms as text), and optional files (the agreement).
- **Decision (owner, 6 December 2026):** the amount received is recorded as money in, but it is **not income** and does not count as profit.
- Goods bought on credit are not a loan: the purchase is recorded as an expense when it is paid (owner, Q9). A loan is only money that came in.
- A **repayment** has a date, the total paid, and how much of it was interest. The admin types the interest part (from the lender's statement); the rest reduces the loan. If the lender kept a fee before paying out, the loan is the full amount borrowed and the fee is recorded as an expense (Running the business › Bank charges) on the same day, so still owed matches the lender's statement (builder choice). Only the interest counts against profit.
- The loan shows: received, principal repaid, still owed, interest paid to date. When still owed reaches ₦0 the loan shows as **paid off**.
- **Decision (owner, 6 December 2026):** a repayment cannot take still owed below ₦0, and a loan's amount cannot be edited below the principal already repaid. A repayment on a voided loan is refused. A loan cannot be dated after today. Charis does not lend money (owner, 6 December 2026), so there are no loans given out.
- A loan is edited with a reason and voided only when it has no repayments that are not voided; its lender can change only while it has none either. A voided loan owes nothing and is left out of the total owed.

### 5.5 Machinery and equipment

- **Decision (owner, 6 December 2026):** "we will update what we spent when we spent it". Machinery is an ordinary entry in the Machinery and equipment group, counted in full in the month it is paid for, in both the profit view and the cash view. There is no spreading over years.
- A machine bought on a loan is recorded as it happened: the loan money coming in, and the purchase going out.
- **Decision (owner, 6 December 2026):** selling an old machine is recorded as other income (Sale of old equipment).

### 5.6 Owner money

- **Decision (owner, 6 December 2026):** money the owner puts in, or takes out for themselves, is recorded as **Owner money in** and **Owner money out**. It shows in the cash view but is never income or expense, so it does not change profit. It has no category and no payee. If the owner paid a business cost personally, the admin records the expense and an Owner money in of the same amount on the same day.

## 6. Reports

### 6.1 Monthly report

For a chosen month (Nigerian time, `Africa/Lagos`). It opens on the last full month.

**Profit view**
- Sales income: distributor orders, supermarket orders, each shown.
- Other income.
- Expenses by group and category, machinery included. A salary counts in the month it was paid, like every other figure (builder choice, following Q2).
- Distributor payouts (§6.3).
- Loan interest.
- **Profit** = income − expenses − payouts − interest. A loss is shown as a loss, in words and colour.

**Cash view**
- Money in: sales, other income, loans received, owner money in.
- Money out: expenses (machinery included), payouts, loan repayments (whole amount), owner money out.
- **Net cash for the month.**

Each figure opens the list of records behind it: entries, payments received, refunds or payouts.

### 6.2 Other reports

- **Year at a glance:** the twelve months side by side, with total income, total spending (expenses, payouts and loan interest), profit, and the year's profit so far.
- **Spending by category:** any date range, highest first, with each category's share of total expenses (machinery included; payouts and loan interest are not categories).
- **Loans:** every loan with what is still owed, and the total owed (on the Loans page, with its own CSV download).
- **Machinery:** every machinery entry in a year, with the total.
- **Download:** the monthly report, Entries, every list opened from a report figure (entries, sales or payouts), the Months list, the loans list and the three Reports sections download as a CSV file for an accountant, holding every row that matches the current filters (not only the rows on screen) with the same figures as the screen: amounts in naira with two decimals, a loss as a negative number with the word "Loss" beside it, and the monthly report with both its profit and cash views.

### 6.3 Money already in the system

- **Sales income** is read from what the system already records, never typed again. **Decision (owner, 6 December 2026):** it counts **when the money arrives** (cash basis): Phase 1 payment credits and Phase 3 supermarket payments, less refunds, by their received date; voided ones are left out.
- **Distributor payouts** (Phase 3) count as money out on their payout date, as a line of their own. A voided payout is left out, except one voided as "{name} got this money; the record was wrong": that money did go out, so it still counts on its payout date while its "Settled outside the site" marks stand, at the amount actually paid (shares less any adjustment taken off) (owner, 6 December 2026). If a mark is undone, only that line stops counting.
- Shares "settled outside the site" with no payout behind them are not counted, because the site has no record of money going out for them; if money went out, the admin records it as an expense (Running the business › Other, with a note); a payout voided as "did not get this money" because it went to someone else is not counted either, so the admin records that money as an expense (Running the business › Other, with a note) and any money later recovered as Other income › Other, with a note; if a distributor paid money back outside the site (a held adjustment settled), the admin records it as Other income › Other, with a note.
- **The Phase 3 delivery charge** on a supermarket order is Charis's estimate of the delivery cost, not a payment. **Decision (owner, 6 December 2026):** it is **not** counted. The real fuel and driver costs are recorded as entries, so nothing is counted twice.
- When a sale or payout in a locked month changes later (§5.1), the report and the Months screen show "Sales changed since this month was locked" (or "Payouts changed…") with the amount (owner, 6 December 2026).

## 7. Admin requirements

### FR-50: Business records section
- **AC-50.1:** an admin sees **Business records** in the admin menu: Monthly report, Entries, Salaries, Loans, Reports, Months, Categories and payees. Anyone who is not an admin is refused by the database.
- **AC-50.2:** every screen works at 375 pixels wide with no sideways scrolling: lists and reports show as cards. The receipt control accepts JPG, PNG and PDF from the phone's camera, photos or files.
- **AC-50.3:** an admin can add, rename and switch off or on categories and payees (and change a payee's kind); system categories stay on; nothing is deleted; every change shows in the history.

### FR-51: Record an expense or other income
- **AC-51.1:** the form asks for the fields in §5.1; amount and date are checked before saving; the payee can be picked or added.
- **AC-51.2:** receipts are stored in a private bucket and opened only through a function that checks `is_admin()` on every request, as for Phase 1 receipts.
- **AC-51.3:** a double click or a lost reply never records the entry (or a salary batch, or a loan) twice. An entry that matches one already recorded (kind, date and amount are equal and either both payees are set and equal, or at least one side has no payee and both references are set and equal; otherwise no warning) is shown with that match and saved only when the admin ticks "This is a different payment" (builder choice). Typing a payee suggests the existing names that match.
- **AC-51.4:** a record dated in a locked month is refused, naming the month and pointing to Months.

### FR-52: Edit or void an entry
- **AC-52.1:** edit and void need a reason; the kind cannot be changed; the old version stays visible in the entry's history.
- **AC-52.2:** an edit from an out-of-date screen is refused with "Changed by {name} at {time}. Reload to see it." and the typed values kept.
- **AC-52.3:** editing or voiding an entry in a locked month, or adding or removing its receipts, is refused until the month is reopened, and the entry page says so before anything is typed. On a new entry, salary, loan or repayment, the locked message appears as soon as a date in a locked month is chosen, and Save is refused.

### FR-53: Salaries
- **AC-53.1:** staff pay list (§5.3), with add and edit (with a reason for a pay change).
- **AC-53.2:** "Record salaries" as in §5.3; every tick starts empty and Save is off until someone is ticked; a person already paid for the month is shown, and recording them again needs "Record another?"; a salary is refused while its salary month or its paid month is locked.

### FR-54: Loans
- **AC-54.1:** record, edit and void a loan, and record its repayments (§5.4), with the still owed figure worked out by the database; a repayment on a voided loan and a loan dated after today are refused; an existing loan in a locked month shows the locked message before anything is typed, and a new loan or repayment shows it as soon as a date in a locked month is chosen.

### FR-55: Lock and reopen a month
- **AC-55.1:** Months lists each month with its status (open, locked, or reopened after a lock), who locked it and when, and every reopen with its date, who and reason (§5.1).
- **AC-55.2:** lock and reopen use the two-step confirmation; reopen needs a reason.

### FR-56: Reports
- **AC-56.1:** the reports in §6, worked out by the database, never from figures sent by the browser.
- **AC-56.2:** every report figure matches the sum of the records it opens, sales and payouts included.
- **AC-56.3:** CSV downloads contain every row matching the screen's filters, with the same columns and figures as the screen.

## 8. Notifications

**Decision (owner, 6 December 2026):** none. Phase 5 sends no emails.

## 9. Release quality requirements

- No Phase 5 data is readable by a distributor or by the public. RLS on every table, and every view follows ARCHITECTURE §5.3.
- Every change to an entry, loan, staff member, payee or category is recorded with who, when, before and after, and cannot be deleted. A reason is recorded wherever one is asked: edits and voids of entries and loans, removing a file, reopening a month and changing someone's pay (builder choice: adding, renaming and switching off categories, payees and staff ask for none).
- Report totals are worked out in the database and proved by pgTAP tests on fixed data (including a loan, a machine, a voided entry, a refund, a voided payout, a payout voided as "got this money", and a locked month).
- Money is NGN in kobo, shown with the shared formatter.
- The test world (`npm run db:fresh`) gains a set of Phase 5 records in every state.

## 10. Definition of done

An admin records a month of business: ingredient and packaging purchases with receipt photos, fuel and a driver, rent and diesel, and the month's salaries from the pay list with one bonus. They record a ₦5,000,000 loan and a ₦3,600,000 machine bought with it, then the first loan repayment with its interest part. They fix one entry with a reason and void another. The monthly report shows sales from distributor and supermarket orders already in the system (by the date the money arrived), the Phase 3 payouts (including one voided as "got this money"), the expenses by category with the machine in full, the loan interest, and the profit. The cash view also shows the loan coming in and the whole repayment going out. The loans report shows what is still owed. They lock the month; a new entry dated in it is refused; they reopen it with a reason, add the entry and lock it again, and Months lists both events. A distributor sees none of it. The CSV matches the screen.

## 11. Owner's answers (6 December 2026)

| # | Question | Decision |
|---|---|---|
| Q1 | Who can see and record business records? | Every admin: "for now our admin is still our staff. we can change later" (§4) |
| Q2 | When does a sale count? | When the money arrives (§6.3) |
| Q3 | Machinery: whole cost when bought, or spread over its life? | Whole cost when paid: "we will update what we spent when we spent it" (§5.5) |
| Q4 | Does Charis lend money out? | No: "we do not lend money" (§3) |
| Q5 | Count the Phase 3 delivery charge automatically? | No; record the real fuel and driver costs (§6.3) |
| Q6 | Load records from before launch? | Yes (§5.1) |
| Q7 | Lock a month once checked? | Yes, and "you can still go back": reopen with a reason (§5.1, FR-55) |
| Q8 | Track bank and cash balances? | Not now (§3) |
| Q9 | Record supplier bills not yet paid? | No; record them when paid (§3) |
| Q10 | Anything missing from the categories? | Anything that fits no category goes under Other, with a note (§5.2) |
| D1 | The rules first written as Proposed (edit with a reason, no future dates, lock and reopen, starting categories, the salary flow, a loan is not income, the repayment limit, selling a machine as other income, owner money, no emails, POS) | All accepted (§5, §8) |
| D2 | A sale or payout corrected after its month is locked | It still changes the month, and the report says so (§5.1, §6.3) |
| D3 | Undo a void | No; record it again (§5.1) |
| D4 | Receipt files are not in the database backup, as for Phase 1 receipts | Accepted for now, with a written recovery step (ARCHITECTURE §8.3) |
| D5 | A payout voided as "got this money" | Counts as money out while its "Settled outside the site" marks stand, at the amount actually paid (§6.3) |
| D6 | Which month the lock checks for a salary (review round 2) | Both months open: the month it is for and the month it was paid (§5.1) |

## 12. Architecture and design

How Phase 5 is built is in `docs/phase-5/ARCHITECTURE.md`; screens in `docs/phase-5/DESIGN.md`, with mockups in `docs/phase-5/mockups/` (canvas: https://claude.ai/artifact/Xc82bhkFnzuQcxycN6FnzX). The new tables and the Business records section need lines in `docs/ARCHITECTURE.md`, `docs/DESIGN.md` and `CLAUDE.md` (listed in `docs/phase-5/ARCHITECTURE.md` §12); the owner's instruction of 6 December 2026 to build and merge without asking is the yes for them.
