# Tests

Every test runs against the local Supabase stack and refuses any other address. Run `npm run db:reset`, then one suite at a time: `test:db`, `test:shared`, `test:auth`, `test:functions`, `test:e2e`. Browser tests are always headless. GitHub Actions (`.github/workflows/tests.yml`) runs every suite on a fresh local stack for each pull request and each push to `main`; `test:shared` fails below 100% coverage of the shared logic.

| Folder | Proves |
|---|---|
| `supabase/tests` | pgTAP: every rule, permission and status in the database |
| `tests/auth` | Real Auth: sign-up, links, passwords, sessions; real concurrency |
| `tests/functions` | The three server functions, their packages and locks |
| `tests/shared` | Money, dates, words and rules, under three time zones |
| `tests/e2e/portal`, `tests/e2e/admin` | Each app's screens, desktop, 375px, and Safari's engine |
| `tests/e2e/scenarios` | Both apps together, desktop, 375px, and Safari's engine |

## How the browser tests are built

| Folder | Holds |
|---|---|
| `tests/e2e/framework` | `fixtures.ts` (the `test` every spec uses), addresses, seed facts and words, people, database lookups, catalogue changes, the mailbox, keyboard and layout checks |
| `tests/e2e/components` | Pieces both apps share: a screen's common locators, the confirm step, a staff action with message and reason, the bank credit form |
| `tests/e2e/pages/portal`, `tests/e2e/pages/admin` | One function per screen, returning its locators and actions |
| `tests/e2e/scenarios`, `tests/e2e/portal`, `tests/e2e/admin` | The specs |

A spec asks for `portal` (the distributor app on its page), `admin` (the staff app on that page), `staff` or `otherStaff` (the staff app in another window), or `otherPortal`. Pages are plain functions, not classes. Each action is a named step (`framework/step.ts`). On GitHub every browser job prints each test's steps under its result, and keeps the HTML report (`report-<project>`) for 5 days; locally, run with `CI=1` to print the steps. A failed test keeps a trace and a screenshot for each browser window it used; on GitHub they are in the job's `failures-<project>` artifact and linked from its HTML report. Open a trace with `npx playwright show-trace <file>.zip`. Anything a test changes that others share (a price, the bank lock, a setting, a function address) is put back after the test by the fixture, even when the test fails or runs out of time; people and their orders are removed the same way.

## Where each requirement is checked

| Requirement | Where |
|---|---|
| AC-01.1 to 01.4, 01.8 | `tests/auth/registration`, `e2e/portal/account` |
| AC-01.5 | `e2e/scenarios` (profile), `orders.test.sql` (copies never move) |
| AC-01.6, 01.7 | `orders.test.sql`, `payments.test.sql`, `e2e/scenarios` (another distributor's order, waiting for approval) |
| AC-01.9 | `staff_actions.test.sql`, `auth/concurrency`, `e2e/scenarios` (close and reopen) |
| AC-01.10, 01.12 | Hand steps of ARCHITECTURE §5.1 and §7: **not rehearsed yet** (stage 6) |
| AC-01.11 | `admins.test.sql`, `auth/admins` |
| AC-02.1 to 02.6 | `catalogue.test.sql`, `orders.test.sql`, `shared/helpers`, `e2e/scenarios` (products, changes after ordering) |
| AC-03.1 to 03.8 | `orders.test.sql`, `auth/concurrency`, `e2e/scenarios` (cart, price change, lost replies) |
| AC-04.1 to 04.13 | `orders.test.sql`, `payments.test.sql`, `functions/invoice_pdf`, `e2e/scenarios` (bank account changes, new invoice, Retry) |
| AC-05.1 to 05.11 | `payments.test.sql`, `functions/get_receipt`, `auth/concurrency`, `e2e/scenarios` (reporting, uploads, lost replies) |
| AC-06.1 to 06.13 | `payments.test.sql`, `effects.test.sql`, `auth/concurrency`, `e2e/scenarios`, `e2e/scenarios/staff-work` (search) |
| AC-07.1 to 07.10 | `payments.test.sql`, `effects.test.sql`, `e2e/scenarios` |
| AC-08.1 to 08.8, AC-09.1 to 09.7 | `delivery.test.sql`, `effects.test.sql`, `auth/concurrency`, `e2e/scenarios` |
| AC-10.1 | Password and second code (`aal2`): `admins.test.sql`, `auth/admins`, `e2e/scenarios/staff-access`. **Cloudflare Access is set up at launch, not here** |
| AC-10.2, 10.3 | `open_admin_enrolment`, `activate_admin`, `remove_admin` and the last-admin rule: `admins.test.sql`, `auth/admins`, `e2e/scenarios/staff-access/second-code` |
| AC-10.4 | `catalogue.test.sql`, `orders.test.sql`, `auth/concurrency`, `e2e/scenarios` (bank account changes) |
| AC-10.5 | Bank lock, owner contact, lost PDF, enrolment, activation and removal notices: `settings.test.sql`, `catalogue.test.sql`, `orders.test.sql`, `auth/admins`, `e2e/scenarios/staff-access/second-code` |
| PRD §10 settings and history | `catalogue.test.sql`, `staff_actions.test.sql`, `e2e/scenarios/staff-work` |
| DASH-01, 06, 07 | `delivery.test.sql`, `shared/helpers`, `e2e/scenarios/staff-work` |
| DASH-02 to 05 | `e2e/scenarios/staff-work`, `effects.test.sql`, `payments.test.sql` |
| NOT-01 to 04 | `delivery.test.sql`, `effects.test.sql` (only the latest email per order can be sent), `staff_actions.test.sql`, `functions/send_notifications`, `e2e/scenarios/staff-work` (`latest-email.spec.ts`, `notifications.spec.ts`) |
| NOT-05, 06 | `e2e/scenarios` (signed-out link), `functions/get_receipt`, `functions/invoice_pdf` |
| DES-01 to 04, 06 to 09 | `e2e/portal/layout`, `e2e/admin/layout`, `e2e/scenarios/checkout/keyboard-only`, and the fit, contrast and target checks in every journey |
| DES-05, DES-10 | By hand, by Charis: **not done yet** |
| Phase 2, AC-20 to 28 (database) | `outlets.test.sql` (import, access, towns, types, save, publish, hide, delete, history, search, suggestions, closing a distributor), `auth/outlets_concurrency`, `auth/outlets_cache` (the 5-minute header, and none on errors); the full map is `docs/phase-2/ARCHITECTURE.md` §7 |
| Phase 2, AC-24 to 28 (admin) | `e2e/admin/outlets` (add, publish, refuse and fix, duplicates, hide and publish again, delete, stale saves, live edits, the list, towns, types, closing and reopening a distributor, signed out), `e2e/admin/layout`. |
| Phase 2, AC-20 to 23 and 26.3 (website) | `e2e/website/where`: browse chips, town page and contact links (email and Facebook links shown, missing phone, WhatsApp, email and website left out, "&" encoded in directions, no "Usually stocks" line when nothing is ticked), 44px targets and no side scroll at 375px, suggestions after 2 characters with arrows, Enter and Escape (also on the "No suggestions" row; earlier text's rows cleared while loading; a closed list does not choose on Enter), a shop-name suggestion (kept when many places match), typed search, another name of a town, a state search grouped by town in area-then-name order, shared `?name=` and `?area=` addresses with Back, "Which …?" and "Did you mean…?" (with matching shops listed after the places), empty and unknown searches with browse chips, type and product filters, no match with Clear filters, a switched-off product, the state fallback ("Here is 1" and "Here are N"), nothing in the town, a state with no shops, old links to a shop or area with no shops, placeholder cards while loading (and the old place's shops cleared when another place is chosen), a failed load of shops or of places with Contact and Try again, staff publish and hide a shop in the admin, each checked by a new visitor in a fresh browser. Runs with `npm run test:website` against `apps/website`; in CI as the `website-desktop` and `website-phone` browser jobs |
| Public website pages | `e2e/website/pages`: every page (home, about, contact, the five product pages) opens with its header and footer, no page errors and no side scroll, at desktop and 375px; a home product card opens its page; the General form has visible labels (Full name, Email, Subject (optional), Message), will not send until the name, a valid email and the message are filled, with errors beside each field and the first wrong field focused, sends the same payload, and keeps what was typed when sending fails; the Contact page's top row has only Phone and Email, centred as a pair (no Location or "Become a distributor" item); the page has one form whose switch has General and Supermarket radios and a Distributor link to the portal's register page (operable by keyboard; `?type=supermarket` opens Supermarket, `?type=shop` does not, and the menu's "Get in Touch" link goes back to General, but not while a message is sending: a held Supermarket send, succeeding or failing, keeps the Supermarket choice and its address and shows its own result (typed values kept on failure), the Distributor link is aria-disabled and does not leave the page, and only one request is sent); a send with no reply ends after 15 seconds (driven by the page clock) in the error message with the values kept and the switch, button and Distributor link enabled again; an enquiry still sends on a browser without `AbortSignal.timeout`; the switch changes the fields, keeps what was typed in each choice and clears a success or error message; the Supermarket choice sends the filled fields (email and message only when given) with the subject "Stockist enquiry: <business name>" and clears on success, shows the error and keeps what was typed on a 500 and on `{"success":false}`, and will not send until the required fields (and a valid email, if given) are filled, with errors beside each field; its phone check refuses 6 and 16 digits and accepts 7 digits, 15 digits and "+234 703-873 6024" (sent trimmed as typed); 44px targets, visible focus and no side scroll in both choices, also at 375px |
| Phase 3 follow-up 1 (owner, 5 and 6 December 2026): payout email method, neutral void email | `owner_fixes.test.sql` (full text of the recorded email by bank transfer, cash and cheque; the corrected email; the neutral voided email; the last four digits only for a bank transfer), `e2e/admin/owner-fixes.spec.ts` (the method shown to staff and in the portal) |
| Phase 3 follow-up 2: a typed payout account survives a password reset or an ended session (1 hour, on this device) | `e2e/portal/payout-account.spec.ts` (ask for a reset link from the sign-in-again step, set a new password, the typed account is back on Profile, saved, then the kept copy is gone; the session ends while typing, sign in again, the typed account is back; Go back keeps nothing), `shared/storage.test.ts` (the kept copy belongs to one email, lasts under 1 hour from the first save, later typing does not extend it, damaged copies are removed, sign-out removes it) |
| Phase 3 follow-up 3: void a payout the distributor did not receive | `owner_fixes.test.sql` (staff only, reason and tick required, stale and repeated voids refused, audit event, shares due again and paid in a later payout, a voided payout carrying an adjustment holds it again, a payout recorded against distributor A and voided makes A's share due again, a closed or unlinked distributor's shares stay forfeited, `my_voided_payouts` for the distributor only, staff history), `supermarkets.test.sql` (a void needs the tick), `e2e/admin/owner-fixes.spec.ts` (the tick "{name} did not receive this money" and its guidance, Void refused without the tick, then voided, the Voided badge, the distributor sees the reason) |
| Phase 3 follow-up 4: a correction with no share points to Void | `owner_fixes.test.sql` (no lines, every share 0, or an adjustment only: refused with `no_shares`, payout unchanged), `e2e/admin/owner-fixes.spec.ts` (the message beside the amount, no confirmation) |
| Phase 3 follow-up 5: no forfeit email | `owner_fixes.test.sql` (unlinking and writing off queue nothing; closing queues only "account closed"; no email mentions forfeited shares) |
| Phase 3 follow-up 6: Settled by hand | `owner_fixes.test.sql` (staff only, note required, stale and nothing-held refused, audit event, no longer owed, out of the payouts figures, the distributor sees it settled but not the note; afterwards voiding or correcting the payout and voiding the return are refused, and every other path is refused or leaves it unchanged; a second return holds only its new shortfall), `e2e/admin/owner-fixes.spec.ts` ("This cannot be undone.", the order page and payout page refusals, the payouts list, the portal words) |

**Not proved here:** hosted Supabase, Google sign-in, real email delivery, a real iPhone or Android, a real authenticator app, Cloudflare. Tests work out the second code from the secret stored in the local database.
