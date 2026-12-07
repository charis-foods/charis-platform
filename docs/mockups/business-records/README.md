# Business Records (Phase 5) mockups

Saved on 6 December 2026 from the Claude Design canvas **"Charis Business Records: Phase 5 mockups"**:
https://claude.ai/artifact/Xc82bhkFnzuQcxycN6FnzX

This folder is a snapshot of that canvas (updated 6 December 2026 after the review of PR #52), so the screens stay in the repo even if the canvas changes. The `.dc.html` files need the canvas runtime, so open them in the canvas, not from the repo. Open the canvas and press **Play** on a screen marked interactive to click through it. Requirements are in `docs/PRD.md` Part R and screen rules in `docs/DESIGN.md` Part R; where they differ, `docs/DESIGN.md` Part R and `docs/DESIGN.md` win. Buttons marked "Mockup" only switch between states for viewing; they are not part of the design.

**All names, amounts and dates are made-up examples.**

## Screens

| File | Screen |
|---|---|
| `Main.dc.html` | Monthly report, profit view and cash view (interactive) |
| `Entries.dc.html` | Entries list with filters |
| `RecordEntry.dc.html` | Record an entry: kinds, categories, Other needs a note (interactive) |
| `Salaries.dc.html` | Salaries: ticks start empty, already paid, record another, the staff add and edit form (interactive) |
| `Loans.dc.html` | Loans: record, edit and void a loan, a loan in a locked month, one loan's repayments (interactive) |
| `EntryDetail.dc.html` | One entry: edit with a reason, void, remove a receipt, locked month, failed upload (interactive) |
| `Reports.dc.html` | Year at a glance, spending by category, machinery bought |
| `Months.dc.html` | Lock, reopen with a reason, lock again, every reopen listed (interactive) |
| `PhoneRecord.dc.html` | Record an expense on a phone with a receipt from the camera, photos or files |
| `Categories.dc.html` | Categories and payees: add, rename, switch off; Other always on (interactive) |
| `PhoneLists.dc.html` | On a phone: monthly report, entries, loans and year as cards (interactive) |
| `PhoneMore.dc.html` | On a phone (375px): salaries, one entry, one loan, months, categories and payees, spending by category, machinery, pay list (interactive) |
| `canvas.json` | Canvas layout |

## Files and images

- The `.dc.html` files are Claude Design components. They render inside the Design canvas, not as plain web pages. None of their code is copied into the apps.
- The logo points to the canvas upload `/_blob/da42854f7edb444171cf3ef7cef78f0d`, which is `assets/charis-logo.png`.
