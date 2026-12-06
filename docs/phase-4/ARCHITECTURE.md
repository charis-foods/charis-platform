# Phase 4 Architecture: For Distributors, For Supermarkets, and Ask Charis

**Status:** Draft v14, 6 December 2026. v14: after the thirteenth review round: starting answers within the 600 limit and checked for it; the matching tests run on the seeded answers from the local stack and the text rules share one fixture with pgTAP; the overlap check sweeps the scroll and the lift clears the button in view; the Questions load on mount. v13: after the twelfth review round: the visitor privacy record moved here from `docs/TERMS.md` (the distributor terms stay as they are, and their portal test passes again); the overlap check limited to each page's main buttons, as PRD FR-43 says; the box skips phone and email texts before sending; narrower quantity words; the header's menu rules only move to 1024px; where the matching and footer tests live; the 100 boundary tests. v12: after the eleventh review round: "active" is buy-and-resell wording only (owner); every seeded phrase reaches its own answer; search tries capped at exactly 6; delivery words by stem; Write an answer for a gone row; scores compared exactly; the portal footer links behind the launch switch; the menu-fit gate in PR 1's Done when; test isolation stated as CI's per-project stacks. v11: after the tenth review round, with the owner's answers (free to register; per/each of 100 or more is a price; measure the menu first; the portal strip unchanged): "Charis" and "foods" ignored in matching; joining-cost questions reach the staff answer; cost questions about buying ask price first unless they say where or find; the phone box closes on in-site links; built-in answers use the button keys; test isolation, second-factor and revoked-session callers, threshold edges; the privacy gate covers the box line. v10: after the ninth review round: shortened place tries need an exact match; a place without "in"; a stale copy refreshed before answering; time limits on every wait; bare numbers next to price words refused; the admin home clears old questions; Restore this version dropped (keep it simple); the phone menu below 1025px (owner). v9: after the eighth review round, with the owner's answers (price answer's supermarket line, the For distributors exception confirmed, prices blocked and quantities allowed, the flood limit accepted): one word split for steps 2 and 3, the fallback shops answer, one-shop wording, delivery-cost questions, show_products kept, button keys, the count source, the rolling hour, and more tests. v8: after the seventh review round: the shop search drops generic words, splits on commas, skips repeats and answers only towns, states and areas (no shop-name answers, as PRD FR-44); one clock for unanswered questions; ₦ with a number is a price word; the supermarket-pay earnings rule needs me, my or we; restore a version from History. v7: after the sixth review round: the shop search before the price check, and a simpler price rule; See all shops uses the place that matched; pills refresh too; suffix price forms; the overlap check in PR 3 with set positions; `private.clock_now()`. v6: after the fifth review round: the box refreshes on Send too, waits for answers before matching, tries each part of a place, and more earnings and quantity words; answer buttons on the For distributors page; the portal's own sign-in switch; database-side cuts and limits; named concurrency and cache tests. v5: after the fourth review round: a cheap, mostly lock-free `record_unanswered`; exact question first; place names searched as typed; answers fetched past the browser cache; tests that make their own shops; the owner's answers (Ask Charis's Become a distributor to `/distributors`, the 90-day wording kept). v4: after the third review round: sign in also in the footer at launch (owner, 6 December 2026, "Footer only" for sign in, in the Where To Buy restyle's session); the portal's header and footer follow the website; matching for "near me", place-plus-distributor questions and "how much do I pay"; answers refresh after 5 minutes; locks, RLS and admin wording. v3: the header menu gains Distributors and Supermarkets with no sign-in link (owner, 6 December 2026: "it should be distributor and supermarkets there thats it"); matching, loading, unanswered and monitoring rules tightened after the second review round. Written after the owner answered `docs/phase-4/PRD.md` §12 ("Accept all suggestions", 6 December 2026). v2: the owner's answers after the five-reviewer review the same day (lead time stays at least 7 days, the For distributors questions are live, footer-only links, the starting answers, the privacy line and the new styles approved), and exact rules for matching, prices, unanswered questions, abuse and release. Built in three pull requests (§8).
**Read with:** `docs/ARCHITECTURE.md` (the whole system; it wins on anything shared), `docs/phase-4/PRD.md`, `docs/phase-4/DESIGN.md`, `docs/phase-2/ARCHITECTURE.md` (Where To Buy, whose public functions Ask Charis reuses).

---

## 1. How the parts connect

- **The two pages** (`/distributors`, `/supermarkets`) are ordinary routes in `apps/website`, written in React like the other pages and built from the website's own components (DESIGN §2.1a). For supermarkets reads nothing from the database. For distributors reads the answers once, for its Questions section (PRD FR-40), through the same loader Ask Charis uses.
- **Ask Charis** is a component in `apps/website` shown on every website page. When a visitor opens it the first time, it calls one public database function for the answers, `website_answers()`. Matching runs in the browser. A question that names a place calls the existing public `search_outlets` (Phase 2). A question nothing matches is sent to `record_unanswered(q)`.
- **One loader:** `loadWebsiteAnswers()` in `apps/website/src/components/AskCharis/answers.ts` fetches once per page load (again after a failure, §6.3) and shares the result between the box and the For distributors page.
- **Staff** manage answers in a new admin section, **Website answers**, through `save_website_answer` and read them through admin views, as Phase 2 does for outlets.
- No AI service, no new library, no background job. The only new pieces are one table of answers, its append-only history, one table of unanswered questions, six functions and three views (§2 to §5).

```mermaid
flowchart LR
  V(["Visitor"]) --> W["apps/website: pages and Ask Charis"]
  W -- "website_answers() (anon, GET)" --> DB[("Supabase")]
  W -- "search_outlets(q) (anon, Phase 2)" --> DB
  W -- "record_unanswered(q) (anon)" --> DB
  S(["Staff"]) --> A["apps/admin: Website answers"]
  A -- "save_website_answer, dismiss_unanswered (admin)" --> DB
```

## 2. What changes where

| Place | Change | PR |
|---|---|---|
| `apps/website/src/screens` and `components` | `DistributorsPage`, `SupermarketsPage`; routes in `App.tsx`; the Questions section of `DistributorsPage` is added in PR 3 | 1 |
| `apps/website/src/components/Header` | desktop and phone menus become Home, Our Products, About Us, Where To Buy, Distributors, Supermarkets, then Get In Touch; no sign-in link, and no Become a distributor (removed by PR #49); the phone menu shows below 1025px (only Header.css's menu rules move from the 649px block to a 1024px block: `.header__right` and `.header__searchBar` hidden, and the `.header__menuIcon`, `.header__menuItems` and `.header__menuItem` rules; the logo size, width, padding and margin rules stay at 649px; owner, "Phone menu below 1025px"). `docs/DESIGN.md` §4's menu line changes to match | 1 |
| `apps/website/src/components/Footer` | Company gains Distributors (`/distributors`) and Supermarkets (`/supermarkets`) after Where To Buy; nothing else changes (PRD FR-42) | 1 |
| `apps/website/src/components/ContactUs` | the line "New to Charis? Read about becoming a distributor" under the switch, to `/distributors` | 1 |
| `apps/website/src/components/WhereTo/WhereTo.tsx` | the no-shops state's Become a distributor goes to `/distributors`; the page's other links are unchanged. Agreed with the Where To Buy restyle (PR #49), which does not change this state | 1 |
| `apps/website/src/distributorSignUp.ts` | adds `portalSignIn` beside `portalRegister` | 1 |
| `apps/website/src/aos.ts` | unchanged; the new pages use `useAos()` on the items DESIGN §1 lists only, and each page's CSS has the reduced-motion rule PR #49 gives Where To Buy, scoped to the page's root and with `!important`, which AOS's own two-attribute selectors need: `@media (prefers-reduced-motion: reduce) { .distributorsPage [data-aos] { opacity: 1 !important; transform: none !important; transition: none !important } }` (and `.supermarketsPage`) | 1 |
| `tests/e2e/website/pages.spec.ts`, `tests/e2e/website/where.spec.ts`, `tests/README.md` | the footer test that expects no Distributors link (`pages.spec.ts`, "Distributors" count 0), the header link counts (including the 800px and 1024px "header shows every link" test, which now checks the phone menu's seven items), and the three Where To Buy checks that expect the no-shops Become a distributor to go to the portal (`where.spec.ts` around lines 145, 503 and 533) change to the new links | 1 |
| `apps/portal/src/layout/Footer.tsx`, `tests/e2e/portal/layout.spec.ts` | the portal's footer copies the website's, so its Company gains Distributors and Supermarkets (to the website's `/distributors` and `/supermarkets`); its top strip keeps today's links (owner, 6 December 2026, "Leave them out"); the two new footer links sit behind the portal's launch switch with Distributor sign in, because those website pages exist only from launch step 9; its link test changes to match | 1 |
| `supabase/migrations/2026120700xx_website_answers.sql` | tables, RLS, functions, views, grants, the 12 starting answers (PRD §8) | 2 |
| `apps/admin/src/websiteAnswers/` | list, add and edit with preview, history, questions with no answer; menu item; an admin home tile "Questions with no answer: list full", shown only when 5,000 are kept (ARCHITECTURE §11 daily check) | 2 |
| `apps/website/src/components/AskCharis/` | the button, the panel, `answers.ts`, matching, live answers; and the For distributors Questions section | 3 |
| Where To Buy page top | the Where To Buy restyle (PR #49), not these PRs | n/a |

## 3. Data

### 3.1 `website_answers`

| Column | Type | Rule |
|---|---|---|
| `id` | uuid, primary key | chosen by the client on create, so a repeated create is the same answer |
| `question` | text | required, 3 to 120 characters; unique on `private.answer_key(question)` |
| `other_ways` | text[] | at most 10, each 2 to 80 characters |
| `answer` | text | required, 1 to 600 characters |
| `buttons` | text[] | at most 2, each one of the keys in §6.4, no key twice (`duplicate_button`); the admin form drops "None" before saving |
| `topic` | text | one of `distributors`, `supermarkets`, `products`, `buying`, `about`, `other` |
| `show_products` | boolean | true only on the starting answer "What products do you make?": the box adds the product list under its text (§6). Not editable in the admin: it is not one of `save_website_answer`'s fields, so an edit keeps it |
| `suggested_order` | smallint, null | 1 to 6; null when not suggested; unique among answers that are on (a partial unique index), so at most 6 are suggested. `save_website_answer` checks in this order: outside 1 to 6 is `invalid`; 6 other answers that are on already suggested is `too_many_suggested`; the number held by another answer that is on is `order_taken` |
| `active` | boolean | on or off |
| `version` | int | starts at 1, +1 on every save |
| `created_at`, `updated_at`, `created_by`, `updated_by` | | as other staff-managed tables; the 12 starting answers have a null `created_by` and a `created` event with a null actor, as Phase 2's seeded shops |

The main question and every other way must keep at least one word after the small words in §6.1 are dropped (`empty_phrase`), so no phrase scores 0 of 0.

**RLS** is on for all three Phase 4 tables, with one admin read policy each (`is_admin()`) and no policy for `anon` or other signed-in people; every write goes through the §5 functions.

- **`private.answer_key(t)`**: lower case, every run of spaces made one space, trimmed, and `?`, `!` and `.` at the end removed. Used for `question` uniqueness and for `unanswered_questions.text_key`, so "How do I pay?" and "how do i pay" are the same.
- **`no_prices`**: `question`, every `other_ways` entry and `answer` are refused (`no_prices`) if they contain `₦`; `#` followed by an optional space and a digit (`#5,000`); `NGN` or `N`, in any case and not part of a longer word, followed by an optional space and a digit (`N5,000`, `n 12500`, `NGN12500`), or straight after a number with an optional space (`5,000 NGN`, `12500 N`); or a number next to a price word: a number of 100 or more followed by `each`, `per`, `a carton`, `a pack`, `per carton` or `per pack` (so "12 per carton" and "10 per order" are quantities, and "5000 per carton" is a price; owner, 6 December 2026, "Block only 100 or more"), or a number within three words after `price`, `prices`, `cost`, `costs`, `costing`, `sells for`, `rrp` or `price:` ("Price: 5,000", "5000 per carton", "it costs 5000"). Quantities stay allowed ("minimum 10 cartons", "2 packs"; owner, 6 December 2026, "No: block prices, allow quantities"); or the word `naira` (any case). The same check is a database constraint and runs in `save_website_answer`.

### 3.2 `website_answer_events`

Append-only history, like `outlet_events`: `id`, `answer_id`, `type` (`created`, `edited`, `switched_on`, `switched_off`), `actor_id`, `at`, `changes` (old and new values of each changed field). No role may update or delete it (`private.keep_fixed`).

### 3.3 `unanswered_questions`

| Column | Rule |
|---|---|
| `text_key` (primary key) | `private.answer_key(text)` |
| `text` | the text as first typed, cut to 200 characters |
| `times`, `first_at`, `last_at` | counts and dates; an index on `last_at` |

`record_unanswered(q)`, in order:
Each call reads the time once, from `private.clock_now()` (ARCHITECTURE §7), and a row counts as old when `last_at <= clock_now() - 90 days`, everywhere: here, in the admin view, in `dismiss_unanswered_older` and in the list-full count, which counts every row still kept.

0. Cuts `q` to 200 characters (a null `q` is ignored); every later step and the key use the cut text.
1. Ignores the text if its key is shorter than 3 characters, if it has 7 or more digits in a row once spaces, dashes, dots, slashes, commas, brackets and `+` between them are removed, or if it contains something shaped like an email address (`x@y.z`).
2. Deletes old rows, but only when the oldest row is that old (one look at the `last_at` index), so most calls delete nothing.
3. If the key is kept already, adds 1 to `times` and sets `last_at` (a single-row update, no lock).
4. If the key is new and 5,000 rows are kept, drops it and answers `done` (no lock).
5. Otherwise takes a transaction advisory lock (`'unanswered_insert'`) only around the insert, checks the count again, and inserts with `on conflict (text_key) do update set times = times + 1, last_at = clock_now()`, so the same new text sent twice at once counts twice and the cap holds.

A flood of new texts therefore waits on the lock only until the list is full; after that, and for repeats, nothing waits. This is an accepted limit of a free box with no server-side rate limit (owner, 6 December 2026, "Accept it"): a scripted flood can fill the list, after which real unmatched questions are dropped until staff clear it (the list-full tile, the daily and weekly checks, Dismiss all and the stop in §4). The anon statement timeout (`docs/phase-2/ARCHITECTURE.md` §9, one of `check:auth`'s recorded settings; Phase 4 adds no new recorded setting) bounds any single call.

Old rows are also deleted when staff open the admin home or the list (each calls `dismiss_unanswered_older(90)` first; the daily check opens the admin home), and the admin view shows only rows that are not old. So texts are hidden at 90 days and deleted at the next question or the next time staff open the admin, whichever is first. The weekly look also notes if no new row has arrived in 30 days, which may mean recording has stopped working. Nothing about the visitor is stored.

## 4. Access

- **Signed out (the website)** gets no table or view grant. It may execute only `website_answers()` and `record_unanswered(q)`, plus Phase 2's `search_outlets` and `outlet_places`.
  - `website_answers()` is called with GET on `rpc/website_answers`, and is `security definer`, `stable`, read only, and returns only answers that are on: `id`, `question`, `other_ways`, `answer`, `buttons`, `topic`, `show_products`, `suggested_order`. It sets `Cache-Control: public, max-age=300` on success and never on an error, as the Phase 2 functions do (it helps the `curl` check and any other caller; the website itself fetches past it, §6.3). The website reloads the answers when its copy is more than 5 minutes old (§6.3), so a change shows within 5 minutes, on a page left open too (AC-45.2).
  - `record_unanswered(q)` is called with POST (a GET can't write), and is `security definer` and writes only `unanswered_questions`, under §3.3. It answers `{ result: 'done' }` whether or not the text was kept, so a caller learns nothing. It is the only place a signed-out visitor can write.
- **Load and abuse.** The database can't tell visitors apart (the website calls Supabase directly), so the limit of 10 an hour (PRD FR-46) is kept in the browser, and the 5,000-row cap and 200-character cut bound what anyone can write. A flood can only fill the list with junk; it can't reach other data. Staff see the count and a full-list notice (DESIGN §4.3), and the admin home shows a "list full" tile, which the daily check covers (ARCHITECTURE §11), and clear it with **Dismiss all**, by age (older than 1, 7 or 30 days), or one row at a time.
- **The stop** (as Phase 2's): if `record_unanswered` is abused, the lead developer adds a migration with `revoke execute on function public.record_unanswered(text) from anon;` that also updates `check:auth`'s recorded grants and the pgTAP grant lists, and deploys it. The box ignores any failure of that call, so visitors see no change; staff stop getting new texts until it is granted again. If `website_answers()` has to be stopped the same way, the box shows "Ask Charis isn't available right now." (AC-43.4) and the For distributors page leaves out its Questions.
- **The list-full count** ("{n} of 5,000 kept" and the admin home tile) is `count(*)` of `unanswered_questions` read by the admin through the table's admin read policy, so it includes rows not yet deleted, as `record_unanswered`'s cap does.
- **Admins** read through `admin_website_answers`, `admin_website_answer_events` and `admin_unanswered_questions` (all `security_invoker`, `where is_admin()`), and change data only through the functions in §5.
- **Distributors** get nothing from these tables.
- ARCHITECTURE §5.3's grants list, the §11.1 smoke check, the pgTAP grant checks (`outlets.test.sql` "a signed-out visitor can call only the two search functions", the grant list in `distributors.test.sql` and the signed-in function list in `safety_rules.test.sql`) and `check:auth`'s recorded grants gain the new functions (`check:auth` itself is launch work in `docs/BUILD-PLAN.md`; Phase 4 adds its entries there).
- **Watching it:** the uptime service gets a keyword check that `website_answers` in production returns at least one answer (ARCHITECTURE §11), beside Phase 2's `outlet_places` check. It sends the publishable key as the `apikey` header, or, where the plan has no custom headers, as Supabase's `apikey` query parameter; at launch it is tested once by breaking the call. The launch smoke check (ARCHITECTURE §11.1 step 7) also sends "smoke check" through `record_unanswered` and the admin then dismisses it, which proves the write once in production.

## 5. Functions

Same rules as ARCHITECTURE §7 and Phase 2 §5: one transaction, lock first (as Phase 2's outlets, transaction advisory locks on `'answer:' || id`, on `'answer_key:' || answer_key(question)` and, when the answer is or becomes suggested, on `'answer_suggested'`, taken in that order), check the caller after the locks, check `expected_version`, write the history, return only what the caller may read.

| Function | Caller | Does |
|---|---|---|
| `website_answers()` | anyone | §4 |
| `record_unanswered(q)` | anyone | §3.3 and §4 |
| `save_website_answer(id, fields, expected_version, from_text_key)` | admin | Creates when no answer has this `id` (`expected_version` null), otherwise updates (`expected_version` must match). A repeated create with the same `id` and the same fields is `done` with the saved version; with different fields it is `stale`. Checks every rule in §3.1. Refuses a 7th suggested answer (`too_many_suggested`) and a suggested order already held by an answer that is on (`order_taken`), including when an answer is switched on with an order another now holds. With `from_text_key` (Write an answer), deletes that unanswered row in the same transaction; if the row has gone meanwhile (dismissed, or deleted as old), the answer is still saved and the result is `done`. Writes one event per save: `created`, or `switched_on` or `switched_off` when the save changes the status (with every changed field listed in `changes`), otherwise `edited`. |
| `dismiss_unanswered(text_key)` | admin | Deletes that row. Repeating it is harmless |
| `dismiss_unanswered_older(days)` | admin | Deletes rows with `last_at <= private.clock_now() - days` (0 to 90, anything else `invalid`), so 0 deletes them all; returns how many |
| `answer_unanswered(text_key)` | admin | Returns the stored text cut to 120 characters, for Write an answer |

**How they answer**, as Phase 2: success `{ result: 'done', id, version }`; stale screen `{ result: 'stale', id, version, by, at }`; field problems as error `invalid_fields` with a detail such as `{"answer": "no_prices"}`, `{"question": "duplicate"}`, `{"suggested_order": "too_many_suggested"}`, `{"suggested_order": "order_taken"}`. The shared admin client maps these to the DESIGN §4.2 words.

## 6. Website details

### 6.1 Matching (PRD FR-44)

In the browser, on the loaded answers. The text is cut to 200 characters first.

**Built-in answers** (price, shops, no shops, no match, can't load, answer no longer there) use the §6.4 button keys too, so their Become a distributor follows the same rule on the For distributors page.

An empty or space-only question is ignored (DESIGN §3.4, Empty Send).

**Pressed, not typed.** A suggested question, a "Did you mean" question or a Questions-section item shows its own answer by `id`, with no matching. If that `id` is no longer in the loaded answers (switched off since), the box says "That answer isn't available any more." with **See common questions**.

**Words.** Steps 2 and 3 use the text's plain words: lower case, every character that is not a letter, digit or `₦` becomes a space, split into words, small words kept, no plural rule (so "prices?" is `prices` and "me?" is `me`). For matching in step 4: lower case; every character that is not a letter, digit or `₦` becomes a space; split into words; drop the small words `charis`, `chari`, `food`, `foods` (the brand, in every answer), `the`, `a`, `an`, `is`, `are`, `do`, `does`, `i`, `how`, `what`, `can`, `you`, `your`, `my`, `me`, `to`, `of`, `for`, `in`, `and`, `there`, `it`, `be`, `from`, `on`, `at`, `with`, `we`, `us`; a word longer than 3 letters ending in `s` (but not `ss`) loses the `s`, so "distributors" matches "distributor". "The text's words" below always means this list, after the small words are dropped.

**Steps, in this order; the first that gives an answer wins:**

1. **Exact question.** If `answer_key(text)` equals an answer's main-question key, show that answer. (A main question can't hold a price, §3.1.)
2. **Shops in a place.** Only if the text has one of the shop words `where`, `buy`, `shop`, `shops`, `store`, `stores`, `stockist`, `stockists`, `sold`, `available` or `find`, is not a cost question without `where` or `find` (a text with a step 3 cost word or "how much" phrase and neither `where` nor `find` goes to step 3 first), has none of the words `become`, `register`, `join`, `apply`, `distributor`, `distributors`, `stock`, `supply` or `supplier`, **and** has a place to try. With `in`, `near` or `around` in the text, the place is the words after the last of them; without one, the box tries the last three, two and one words of the text (small and generic words dropped), as shortened tries. The place is the words as typed after the **last** `in`, `near` or `around`, first split at commas ("Port Harcourt, Rivers" gives "Port Harcourt" and "Rivers"; the "whole place" is the parts joined by a space), then with other punctuation, the small words (so "me" goes) and the generic words `here`, `market`, `markets`, `supermarket`, `supermarkets`, `shop`, `shops`, `store`, `stores`, `city`, `town`, `area`, `state`, `place` and `bulk` dropped, and **no** plural rule, so "Lagos" stays "Lagos"; if nothing is left, go on to step 3. Otherwise the box tries, in order, the whole place, then each comma part, then the first three, two and one words of the first part, each cut to 60 characters and skipping any text already tried, stopping after 6 searches (when there are more than 6 candidates, the one-word tries are dropped first, then the two-word, then the three-word), and uses the first `search_outlets(q)` answer that is a `town`, `state`, `area` or `choose`, where a shortened try (anything but the whole place or a comma part) counts only if the town, state or area returned, normalised as Where To Buy does, equals the text tried (so "New" does not match the area "New GRA"), and a `choose` on a shortened try counts only when `place.same_name` is true and that name equals the text tried (so "Port Harcourt, Rivers" and "Port Harcourt please" find Port Harcourt); at most 6 calls, one at a time. A `name` answer (a shop name) is not used: PRD FR-44 answers towns, states and areas only. That answer is read as follows:
   - `kind` `town`, `state` or `area` with `total` > 0 and `fallback` false: the shops answer, naming `place.town` and `place.state` (or `place.state`, or `place.area`), the count ("There is 1 shop that sells Charis Foods in …" or "There are {total} shops …"), up to 3 shops' names and areas, and **See all shops** to `/where?q={the text of the search that gave this answer}`.
   - `kind` `town` with `fallback` true and `total` > 0 (a known town with no shops, in a state that has some), as Where To Buy says it: "We don't have shops in {place.town} yet. There are {total} in {place.state} State.", up to 3 of those shops, and **See all shops** to `/where?q={place.state}`.
   - `kind` `town`, `state` or `area` with `total` 0: "We don't have shops in {place.town, place.state or place.area} yet." with **Contact us** and **Become a distributor**.
   - `kind` `choose`: "{place} matches more than one place. See them on Where To Buy." with **See all shops** to `/where?q={the text of the search that gave this answer}`.
   - anything else (`none`, `all`, `name`) or any error: go on to step 3.
3. **Price.** A price question gets the fixed price answer (PRD FR-44). The text is one if either:
   - it has a cost word (`price`, `prices`, `pricing`, `priced`, `cost`, `costs`, `₦` or `naira`) and is not about earnings, delivery or joining (no word starting with `deliver`, `ship`, `freight`, `courier` or `transport`, and none of `become`, `register`, `registration`, `join`, `joining`, `apply` or `free`); or
   - it has a "how much" phrase (`how much is`, `how much are`, `how much does`, `how much do`, `how much for`, `how much a`, `how much per`, `how much each` or `how much one`) and is not about earnings, quantity, delivery or joining (none of the phrases `need to order`, `need to buy`, `how many`, and none of the words `minimum`, `quantity`, `long`, no word starting with `deliver`, `ship`, `freight`, `courier` or `transport`, and none of `time`, `become`, `register`, `registration`, `join`, `joining`, `apply` or `free`). Delivery-charge questions so go on to staff answers and, if none matches, are recorded for staff.
   "About earnings" means it has `earn`, `earned`, `earning`, `earnings`, `paid`, `payout`, `make`, `money`, `commission`, `income`, `profit` or `margin`, or has `pay`, `pays`, `get` or `gets` together with `supermarket` or `supermarkets` **and** with `me`, `my`, `i` or `we` (so "how much does a supermarket pay me" is about earnings, but "how much does a supermarket pay for a carton" is a price question). A word that starts with `₦` ("₦5000") counts as the cost word `₦`.
4. **Staff answers.** Each answer's score is the best, over its main question and each other way, of the share of that phrase's words found in the text's words. A phrase of one word counts only when the text has at most 2 words. If the best score is at least 0.6 and at least 0.15 above the next answer's, show that answer (and, for `show_products`, the product list under its text). Otherwise, if any answers score at least 0.4, show up to 3 of them as "Did you mean", highest first, then by suggested order (suggested answers before others), then by main question. Otherwise go on.
5. **No match.** "Sorry, I don't have an answer for that yet.", and `record_unanswered` once for that text in this tab (§6.3).

**Products** are the five product pages the website already has (`/product/syrup`, `grain`, `meal`, `oats`, `date`), with their names, from the website's own list, not the database.

### 6.2 Worked examples (with the PRD §8 starting answers; PR 3's Vitest table)

| Visitor types | Result |
|---|---|
| can I buy in bulk and resell | shop word and "in": place "resell" ("bulk" and "and" dropped) finds no town, state or area; staff answer "Can I buy in quantity and resell?" ("buy in bulk" scores 1.0) |
| where can I buy in Port Harcourt | shops answer for Port Harcourt, Rivers |
| where can I buy in Kano (a known state, no shops) | "We don't have shops in Kano yet." |
| where can I buy in Surulere (when two Where To Buy towns called Surulere exist, in different states; the PR 3 test makes them) | `choose`: "Surulere matches more than one place. See them on Where To Buy." |
| where can I buy in Port Harcourt, Rivers | the part before the comma: shops answer for Port Harcourt |
| where can I buy in Port Harcourt please | the first two words: shops answer for Port Harcourt |
| how much do I make from a supermarket | not price ("make"); "How do I get paid…" ("how much does a supermarket pay" 0.67, next 0.5) |
| how much do I need to order | not price ("need", "order"); "Is there a minimum order?" (its other way "how much do I need to order" 1.0) |
| how much does it cost to buy a carton | price answer ("cost") |
| what is the price to order a carton | price answer ("price") |
| how much do distributors pay for a carton | price answer |
| how much does a supermarket pay for a carton | price answer (no me, my, i or we) |
| is it ₦5000 a carton | price answer (a word starting with ₦) |
| What are your prices? | price answer ("prices?" is the word `prices`) |
| how much does a supermarket pay me? | not price ("me?" is `me`); "How do I get paid…" |
| how much does delivery cost | not price ("delivery"); Did you mean, in order: "How long does delivery take?" ("delivery time" 0.5, suggested 4), "Do you deliver to my state?" ("delivery areas" 0.5), "How do I get paid…" ("how much do I earn" 0.5) |
| where can I buy in New Haven (stubbed: "New" returns the area New GRA) | "New Haven" finds nothing; "New" is a shortened try and "New GRA" isn't "New", so it goes on: "Where can I buy Charis Foods?" |
| where can I buy Charis Port Harcourt | no "in": the last two words "Port Harcourt" match the town exactly: shops answer for Port Harcourt |
| how do I apply | "Tell me about being a distributor" ("apply" 1.0, text of one word) |
| where can I buy in {a Rivers town with no shops} (stubbed `fallback`) | "We don't have shops in {town} yet. There are 9 in Rivers State." with 3 rows |
| is Charis sold in the market | place: nothing left once "market" is dropped, so no search; Did you mean "Where can I buy Charis Foods?" ("where is Charis sold" 0.5) |
| Is Charis halal? | no match ("Charis" is ignored), recorded |
| how much does it cost to become a distributor | not price ("become"); "Tell me about being a distributor" ("cost to become a distributor" 1.0) |
| how much does it cost to buy a carton in Lagos | cost question without "where" or "find": price answer |
| where can I buy Charis in time for Christmas | place "time Christmas": no town, state or area, and shop names aren't used; "Where can I buy Charis Foods?" ("where to buy" 1.0) |
| how much does delivery take | not price ("delivery"); "How long does delivery take?" (0.67) |
| where can I find Charis at a good price in Lagos (stubbed: Lagos with no shops) | shop words and "in", so the shop search runs first: "We don't have shops in Lagos yet." |
| shops in Lagos (a state with no shops yet; Vitest with a stubbed result, since other tests publish Lagos shops) | place "Lagos": "We don't have shops in Lagos yet." |
| where can I buy Charis near me | place words after "near": none ("me" is a small word), so no search; "Where can I buy Charis Foods?" |
| stores near me | no search; "Where can I buy Charis Foods?" ("stores near me" 1.0) |
| where can I buy in bulk in Lagos | place is "Lagos" (after the last "in"): shops answer for Lagos, or "We don't have shops in Lagos yet." |
| where can I become a distributor in Lagos | "distributor", so no search; "Tell me about being a distributor" |
| how much do I pay for a carton of syrup | price answer |
| how much per carton | price answer |
| how much do I need to pay for a carton | price answer ("need to pay" is not a quantity phrase) |
| how much is a carton to order | price answer |
| How do I become a distributor in Lagos? | no shop word, so no search; "Tell me about being a distributor" ("become a distributor" 1.0) |
| do you deliver in Kano | no shop word; "Do you deliver to my state?" ("do you deliver" 1.0, text words "deliver kano") |
| How do I become a distributor? | "Tell me about being a distributor" |
| how do distributors get paid | "How do I get paid for a supermarket I introduce?" |
| How do I get paid for a supermarket I introduce? | exact question: that answer |
| how much is a carton of syrup | price answer |
| what are your prices | price answer |
| how much does a supermarket pay me | not price ("pay"); "How do I get paid…" ("how much does a supermarket pay" 1.0) |
| how much do I earn from a supermarket | not price ("earn"); "If I introduce a supermarket…" and "How do I get paid…" both score 1.0, so Did you mean with both (suggested one first), and no third ("stock my shop" shares no word); pressing either shows it |
| What products do you sell? | "What products do you make?" with the product list |
| is there a minimum order | "Is there a minimum order?" |
| do you deliver to Lagos | "Do you deliver to my state?" |
| what is the weather today | no match, recorded |
| call me on 0803 123 4567 | no match, not recorded |

### 6.3 Other website rules

- **Unanswered:** the box applies the same 7-digit and email test as §3.3 before sending, so such texts never leave the browser; sent once per text per tab (the texts already sent are kept in `sessionStorage` with the send times, so a reload doesn't send one again), at most 10 in any rolling 60 minutes (send times kept in `sessionStorage`, so they survive a reload of the tab; a text not sent because of the limit is not sent later; wrapped in try/catch so private browsing still works). Its failure is ignored.
- **Loading:** `loadWebsiteAnswers()` fetches with `cache: 'no-cache'` (so the browser asks Supabase each time rather than reusing its own copy; the header stays for the `curl` check and other callers), at most once per page load, only when the box or the Questions first need them (AC-43.6), and shares the result; it fetches again when the box is opened, a question is sent, a suggested or Did you mean pill is pressed, or the Questions shown, and its copy is more than 5 minutes old (AC-45.2). If such a refresh fails, the old copy stays in use; can't-load shows only when there is no copy. A question sent, or a pill pressed, while the copy is over 5 minutes old waits for the refresh (up to 8 seconds) and is answered from the new copy, or from the old one if the refresh fails. Every wait has an end: the answers request is aborted at 8 seconds, so Try again starts a new one; the shop searches in step 2 share an 8-second budget, after which the box goes on to step 3; while they run, a "Looking for shops…" line shows; questions are handled one at a time, in the order sent. The For distributors page fetches the answers as it mounts (through `loadWebsiteAnswers()`), shows the Questions once loaded, and refreshes them when they come into view and the copy is over 5 minutes old. A question sent before any answers have loaded waits ("Loading answers…" under it) and is matched when they arrive; it is never matched against nothing, and never recorded as unanswered while the answers are missing. It waits up to 8 seconds; after that, or on an error, the box shows can't-load with **Try again** and the For distributors page leaves out its Questions. Try again, or opening the box again, fetches once more (never two at a time). A reply after 8 seconds is ignored.
- **State:** the conversation lives in `sessionStorage` for the tab, as PRD FR-43 says. Nothing else is stored.
- **Placement:** one `AskCharis` in `App.tsx`, outside `Routes`, so the conversation stays across pages; on phones (full screen) a button or link to another page inside the site closes the box (the conversation is kept), and on desktop the panel stays open; it never covers a page button, as DESIGN §3.1 says.

### 6.4 Answer buttons

| Key | Label | Goes to |
|---|---|---|
| `become_distributor` | Become a distributor | `/distributors` (owner, 6 December 2026: every Become a distributor inside Ask Charis goes to the For distributors page, as Where To Buy's); on the For distributors page itself, in Ask Charis and in its Questions, `portalRegister`, as the page's own button (owner, 6 December 2026, "Yes, sign-up on that page") |
| `distributor_sign_in` | Distributor sign in | `portalSignIn` |
| `contact` | Contact us | `/contact` |
| `contact_supermarket` | Contact us about stocking Charis | `/contact?type=supermarket` |
| `where_to_buy` | Where To Buy | `/where` |
| `distributors_page` | For distributors | `/distributors`; not shown on the For distributors page itself |
| `supermarkets_page` | For supermarkets | `/supermarkets`; not shown on the For supermarkets page itself |

PR 3 tests that each key renders that address.

## 7. Admin details

Routes `/website-answers`, `/website-answers/new`, `/website-answers/:id` and `/website-answers/unanswered` (DESIGN §4), a menu item after Outlets, the usual staff layout and phone cards. The live preview reuses the website's message bubble styles copied into the admin (apps don't import from each other, CLAUDE.md).

## 8. Build order

| PR | Contains | Done when |
|---|---|---|
| 1 | Built on main after PR #49 (merged, bc896e4). The two pages (without the For distributors Questions), the header and footer links, the Contact line, Where To Buy's no-shops link, `portalSignIn`, the reduced-motion rule, the existing tests that change (§2) | e2e at desktop and 375px (headless): every section and button, neither page top showing the cream band or corner pictures, the links (AC-40.2, AC-41.1, AC-42.1 to AC-42.3), the header's seven items in order with no sign-in link (the phone menu's last item keeps its label "Get in Touch"), the header's logo height and box unchanged at 800px, no side scroll at 768px, the full menu measured on one line at 1025, 1280, 1440 and 1920px (if it doesn't fit, PR 1 stops before merge and the owner chooses from screenshots, "Measure first, then ask"), page titles, no side scroll, buttons in the page content at least 44px, only DESIGN §1's items carry `data-aos` and no heading or paragraph does, nothing moves with reduced motion (`emulateMedia`), no prices, no long dashes. `tests/README.md` gains a Phase 4 table of where each AC is checked. The footer's **Distributor sign in** is built here behind one named constant in each app, off (`showFooterSignIn` in `apps/website/src/distributorSignUp.ts`, and the same in the portal's footer, since apps share no code), with tests that render each footer with it on and check the address (each Footer takes the switch as a prop that defaults to the constant, rendered in Vitest with React's `renderToStaticMarkup` inside a `MemoryRouter`, in `tests/shared/footer_switch.test.ts`; no new library); the switch also controls the portal footer's Distributors and Supermarkets links; launch step 9 turns the switches on and updates the footer e2e expectations in the same change; launch step 9 turns both on (AC-42.1's launch clause is checked then). Page buttons that can sit at the foot of the screen carry `data-bottom-cta`, and the two pages' closing blocks leave 96px below their button on phones (the overlap check itself is in PR 3, which builds the button) |
| 2 | Migration, admin section | pgTAP: every rule in §3 to §5 with one-over and one-under boundaries (lengths 2/3 and 120/121, 80/81, 600/601, 10/11 phrases, order 0/1 and 6/7), every `no_prices` form in each field (including `99 per carton` and `99 each` allowed, `100 per carton`, `100 each`, `1,000 per carton`, `12,500 each`, `5000 a pack` and `price 5` refused), empty phrases, the suggested-order check order, duplicate questions by key, the 7th suggested, `order_taken` including switch-on, repeated and conflicting creates, stale saves, each event type written once, Write an answer removing its row, non-admin, distributor, signed-out, admin without the second factor (aal1) and admin with a revoked session callers refused with data unchanged, for all four admin functions and the three `admin_*` views; `record_unanswered` repeats, empty and 2-character texts, 6 and 7 digits in a row, email texts, 4,999/5,000/5,001 rows, 89/90/91 days; `dismiss_unanswered_older` with 0 and 90; `website_answers()` leaving out switched-off answers and returning exactly the eight keys in §4, setting `Cache-Control: public, max-age=300` on success and not on error, and `tests/auth/answers_cache.test.ts` (a real HTTP GET on the local stack, as Phase 2's `outlets_cache.test.ts`) showing the header on success and not on error; grants; the 12 starting answers (12 rows, 6 suggested, every field within the §3.1 lengths, no long dash, no `no_prices` match, buttons in the list). `record_unanswered` with 200, 201 and 10,000 characters and null; `dismiss_unanswered_older` with -1, 0, 1, 90 and 91; the list-full tile's count (all rows kept, including not yet deleted ones) at 4,999 and 5,000; `show_products` kept after an edit; `answer_unanswered` with 120 and 121 characters, a dismissed key and a non-admin; `save_website_answer` with a `from_text_key` whose row has gone (saved, `done`); a duplicate button key; the phone texts "+234 803 123 4567", "(0803) 123-4567" and "0803.123.4567" not kept and "I need 3 cartons and 4 packs" kept; the concurrent cases in `tests/auth/answers_concurrency.test.ts` with separate connections (two saves of the same suggested order, the same question, and a double-submitted create, each ending as `order_taken`, `duplicate` or `done`, never a raw error); the same new unanswered text sent twice at once counting 2, and with 4,999 kept, two different new texts at once ending at exactly 5,000. e2e at desktop and 375px: add, edit, switch off, suggested limit, order taken, stale, every DESIGN §4.2 message, history, dismiss, dismiss all and by age, Write an answer |
| 3 | Ask Charis and the For distributors Questions | Text rules: one fixture, `tests/shared/fixtures/text_rules.json`, lists strings with the expected `answer_key`, empty-phrase and phone-or-email results; pgTAP checks the SQL functions against it and Vitest checks the website's copies, so the two can't drift. Seeded phrases: a `test:auth` test reads the 12 answers from the local stack's `website_answers()` and runs every seeded main question and other way through the matcher, so the test always uses what the migration loaded. Vitest, in `tests/shared/ask_charis_matching.test.ts` (run by `test:shared` in CI), against a pure matcher module that takes the answers and a search function as inputs (no `import.meta.env`), which joins the coverage list: the §6.2 table; plurals, ties and their order, the price words, empty phrases, and scores at exactly 0.6, 0.4 and a gap of exactly 0.15 (scores compare as whole-number fractions, cross-multiplied, so no rounding error); a place with more than 6 candidates making exactly 6 searches; "how much does it cost to ship a carton to Kano" and "how much is it to get it delivered to Lagos" not price. e2e on `/distributors` and on another page: the price question and "where can I buy in Kano", checking each Become a distributor address; on a phone, See all shops closing the box on Where To Buy. e2e at desktop and 375px with route-stubbed results for each `search_outlets` kind, `fallback`, `total` 0 and an error: open and close, keyboard, every state in DESIGN §3.4, a staff change appearing, a price question, pills showing their answer by id and a pill whose answer was switched off, one test on the local stack with no stubbing that first makes its own uniquely named town with 4 published shops, some with phone and email in the database (`tests/e2e/framework/outlets.ts`, as `where.spec.ts` does), asks "where can I buy in {that town}" and "where can I buy in Kano" (a state in `locations`), and checks the count, 3 rows, no phone, WhatsApp, email or website, and the See all shops address; a staff change showing on an open page once its copy is over 5 minutes old (clock moved forward, with the `no-cache` fetch); no cookie set, and every request the box makes after the page has loaded going to the Supabase host and the §4 and §6 functions only (requests recorded from after page load); no answers request before the box is first opened; `role="log"` with `aria-live="polite"`; a 300-character question cut to 200; every button key's address (§6.4), an unmatched question recorded once and its failure ignored, the 11th in an hour not sent and the 11th sent once the first send is over 60 minutes old, blocked `sessionStorage`, one test on the local stack with no stubbing that a no-match question writes its row, can't-load, Try again and a late reply, one fetch per page load shared with the page, a refresh on Send and on a pill press after the clock moves past 5 minutes, with the first question after that answered from the new copy, a hung search going on to step 3 after 8 seconds with "Looking for shops…" shown meanwhile, Try again after a hung load starting a new request, the conversation kept after moving to `/about` and after a reload, focus back on the Ask Charis button after X, the number of `search_outlets` requests (2 for "where can I buy in Port Harcourt please", 0 for a question with no place), the See all shops address for "Port Harcourt please" and "Port Harcourt, Rivers" (`q=Port Harcourt`), the Ask Charis button never covering a page's main button at 375px (the buttons marked `data-bottom-cta` in DESIGN §3.1), sweeping the scroll in steps of 20px or less past each of them, a failed refresh keeping the old copy, a question sent while loading answered once the answers arrive and not recorded, the For distributors page's answer buttons (Become a distributor to the register page, no self-link), the Questions section's order, cap and absence, the text field in view at 375 by 400 |

**Test data:** CI runs each Playwright project against its own local stack with one worker, so projects can't disturb each other. Within a project, a test that adds, edits, switches off or reorders answers makes and changes its own answers, with a question containing a unique token, and puts things back; tests find rows and pills by their own unique text, never by position or count; tests that read the 12 starting answers or the Distributors Questions only read, or stub `rpc/website_answers`; the tests that must move the six shared suggested orders, and Dismiss all, run in the admin-desktop project only. Locally, run these specs with `--workers=1`.

Each PR is reviewed by the five-reviewer review and merged when it agrees 5/5 and CI is green (owner, 6 December 2026).

## 9. Release

- **Order:** the migration reaches production (`db push`, ARCHITECTURE §11.1) before the website and the admin that call it. The portal's new Distributors and Supermarkets links point at the website, so they work once the website's domain moves (launch step 9), like the portal's other website links.
- **Privacy notice (launch gate, not yet done):** Charis's adviser confirms the line under the Ask Charis box (PRD FR-43), which is the notice website visitors see, and this record of what Ask Charis keeps, for the adviser: "When Ask Charis can't answer a question, we keep only the words typed (we try never to keep a phone number or email address, and nothing else about the visitor) so staff can add answers. Only Charis staff see them, and they are deleted after about 90 days (the next time staff open the admin or someone asks a new question)." It is not added to `docs/TERMS.md`, which is the distributor terms and privacy notice shown in the portal word for word (`tests/e2e/portal/account/terms.spec.ts`).
- **Timing:** after launch, edit one answer on the hosted stack and note how long the website takes to show it; if it is over 5 minutes, shorten `max-age` or reword AC-45.2. If the website is early, the box shows "isn't available" (AC-43.4) and the For distributors page leaves out its Questions, so nothing breaks.
- **Lead time** stays at least 7 days (owner, 6 December 2026, "Keep 7 days"); nothing to change in Settings.
- **Order of suggested answers:** all six orders are used by the starting answers, so moving one means unticking it first; the Order field's help says so.
- **Starting answers:** before the website goes live, the owner reads the 12 answers in the admin's Website answers and edits any wording (owner, 6 December 2026, "Seed the 12 answers now").
- `website_answers()` and the Cache-Control header are checked once more on the hosted stack with `curl -i`, as Phase 2's functions were, and the uptime keyword check on it is added (ARCHITECTURE §11).
- **Restore:** after a database restore, admins re-check Website answers (edits since the backup are lost) and accept that unanswered questions since the backup are gone (ARCHITECTURE §7).
