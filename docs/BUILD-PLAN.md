# Build plan

Agreed with the project owner on 30 November 2026. `ARCHITECTURE.md` is the authority; this is only the order we work in. It splits stage 1 of ARCHITECTURE §13 into smaller steps.

**For every step:** explain it and list the files, wait for the owner's yes, build only that, run its tests, show the result. The owner tries it and approves before the next step. Nothing is committed, pushed or deployed unless the owner asks. Work is done in one Claude window at a time.

**Where:** on the lead developer's Mac. Supabase runs in Docker. Portal `localhost:5173`, admin `localhost:5174`. No staging environment.

| Step | What | Stage |
|---|---|---|
| 1 | Project setup: empty workspace and local Supabase | 1 |
| 2 | Accounts database: tables, permissions and their tests. No screens | 1 |
| 3 | Look and layout: styles, header and footer for both apps | 1 |
| 4 | Distributor sign-up: register, verify email, sign in, reset password | 1 |
| 5 | Staff sign-in: email and password | 1 |
| 6 | Applications: approve, decline, close and reopen | 1 |
| 7 | Emails and settings | 1 |
| 8 | Hosted check on a throwaway Supabase project | 1 |
| 9 | Products, prices, delivery charges and bank lock | 2 |
| 10 | Cart, checkout and invoice PDF | 3 |
| 11 | Payments, delivery, hardening, launch | 4 to 7 |

Steps 9 to 11 are split the same way when we reach them.

**Earlier code:** `charis-platform-backups/code-not-approved-2026-11-30`, outside this repo, is reference only. Each piece is reviewed and retested before any of it is used. Six of its 295 database tests failed when last run; the cause is not known.

**Before step 9:** settle the plus and minus quantity rule in `DESIGN.md`.

**Typing (project owner, 30 November 2026):** everything we write in JavaScript is TypeScript (`.ts`, `.tsx`) with strict settings. No `.js` or `.mjs`, no `any`, and no unchecked casts. Data from outside our code (web replies, forms, storage, settings) is checked with Zod, and its type is taken from the Zod schema. Database types are generated from the database. SQL stays SQL.

**Order changed:** 2d (settings and email jobs) was built before 2c (staff), because the lead developer's functions must send a notice.

**2c was built in two parts (project owner, 1 December 2026).** Basic staff sign-in came first. The rest is now built and tested (2 December 2026): the second factor (`aal2` in `is_admin()`), enrolling and "Waiting for access", `open_admin_enrolment`, `activate_admin`, `remove_admin` and their notices (naming the admin who removes), and the remaining `admins` columns. Of the two questions for the owner, the first is answered: only the code checked at activation counts (ARCHITECTURE §5.4). Still open: does `admins.email` follow a changed login email? The only staff logins are the local seed's, below; each has a second code set by `npm run db:secrets`.

**Step 3 leaves out** the footer's copyright line, the blog and the three social links until Charis confirms them. `brand/` stays until the owner has seen the copies.

**Step 4 is basic sign-up and sign-in.** Left for later: Google. The terms are `TERMS.md`, version 2026-12-06 (owner, 6 December 2026). **Step 8 (hosted):** phone auto-confirm must be off (`[auth.sms] enable_confirmations = true` locally). With it on, sign-up tells anyone which emails have accounts. `check:auth` must check it, and the sign-up reply itself.

## Built overnight, 1 December 2026 (for the owner to review)

The owner asked for at least the next 10 steps to be built and tested without stopping, following the decisions already accepted. Step 8 was skipped, because it needs hosted accounts. Nothing was committed, pushed or deployed.

| Step | What |
|---|---|
| 5 | Staff sign-in: email and password, forgot password, refused and removed accounts |
| 6 | Applications and accounts: approve, decline, close, reopen, matches |
| 7a | Settings, notifications, unsent emails, resend, test email, change history |
| 7b | Distributor profile: details, password, email change |
| 9a | Products, variants, prices, restrictions, delivery zones, places |
| 9b | Bank account lock and the admin's matching account |
| 10a | Cart, quote, placing an order, invoices |
| 10b | Invoice PDF and download |
| 11a | Reporting a payment, receipts, reviewing, recording, flagging, reconciling, correcting, voiding |
| 11b | Cancel, refund, close as refunded, reopen, revised invoice, tell them they can pay |
| 11c | Delivery: schedule, reschedule, complete, undo |
| 11d | Queues, totals, order search, every order email, the full journey across both apps |

**Choices made that no document settles. The owner may change any of them:**
1. Plus and minus on quantities move by the step and never leave an allowed quantity; typing another number says what is allowed (the open `DESIGN.md` rule).
2. `my_orders`, `order_money` and `order_wording` were added beside the views in ARCHITECTURE §5.3, so one place decides the wording and the balance; each shows only the caller's own orders, or any to staff.
3. `cart_is_mine`, `cart_item_allowed`, `admin_account_allowed`, `bank_account_ready`, `invoice_for_pdf` and `receipt_file` are helpers the rules and the functions need.
4. Closing needs a reason on the screen as well as a message. Approving and reopening may have a message, but do not need one.
5. `shared_with` and `similar_to` are lists of orders, because one transfer may cover more than two.
6. Limits: messages 1,000 characters, reasons 500, notes 2,000, prices up to ₦1 billion, 20 credits at once.
7. After more money on a confirmed order, the email says to check the portal for the balance.
8. A refund cannot be recorded on a cancelled order, and money already refunded cannot be voided or corrected below what was refunded.
9. `pdfjs-dist` is a test-only package, to read the PDF's text. The PDF's fonts are Nunito from Google Fonts, cut down to Latin and ₦.
10. Email words, refusal words and the calendar follow the mockups where they have them and are plain English where they do not.

**Still to do before anything is hosted:** the owner's open question in the 2c paragraph above; Google sign-in; step 8; `check:auth`; `wrangler.jsonc`; the uptime and launch steps of ARCHITECTURE §11; Charis's real facts, terms, prices, photos and bank account; a real iPhone; the hardening list of stage 6.

**Run the suites one at a time** (`test:db`, `test:shared`, `test:auth`, `test:functions`, `test:e2e`); they share one local database. `npm run db:reset` first gives a clean one with the test logins below.

| Test login (this Mac only) | Password |
|---|---|
| `staff@example.test`, `staff-two@example.test` | `TEST_STAFF_PASSWORD` in `.env.local` |
| `approved@example.test`, `pending@example.test`, `declined@example.test`, `closed@example.test` | `TEST_DISTRIBUTOR_PASSWORD` in `.env.local` |
