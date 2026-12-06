# Phase 4 Architecture: For Distributors, For Supermarkets, and Ask Charis

**Status:** Draft v1, 6 December 2026. Written after the owner answered `docs/phase-4/PRD.md` §12 ("Accept all suggestions", 6 December 2026). Built in three pull requests (§8).
**Read with:** `docs/ARCHITECTURE.md` (the whole system; it wins on anything shared), `docs/phase-4/PRD.md`, `docs/phase-4/DESIGN.md`, `docs/phase-2/ARCHITECTURE.md` (Where To Buy, whose public functions Ask Charis reuses).

---

## 1. How the parts connect

- **The two pages** (`/distributors`, `/supermarkets`) are ordinary routes in `apps/website`, written in React like the other pages and built from the website's own components (DESIGN §2.1a). They read nothing from the database.
- **Ask Charis** is a component in `apps/website` shown on every website page. When a visitor opens it the first time, it calls one public database function for the answers, `website_answers()`. Matching runs in the browser. A question that names a place calls the existing public `search_outlets` (Phase 2). A question nothing matches is sent to `record_unanswered(q)`.
- **Staff** manage answers in a new admin section, **Website answers**, through `save_website_answer` and read them through admin views, as Phase 2 does for outlets.
- No AI service, no new library, no background job. The only new pieces are one table of answers, its append-only history, one table of unanswered questions, five functions and three views (§2 to §4).

```mermaid
flowchart LR
  V(["Visitor"]) --> W["apps/website: pages and Ask Charis"]
  W -- "website_answers() (anon, cached 5 min)" --> DB[("Supabase")]
  W -- "search_outlets(q) (anon, Phase 2)" --> DB
  W -- "record_unanswered(q) (anon)" --> DB
  S(["Staff"]) --> A["apps/admin: Website answers"]
  A -- "save_website_answer, dismiss_unanswered (admin)" --> DB
```

## 2. What changes where

| Place | Change | PR |
|---|---|---|
| `apps/website/src/screens` and `components` | `DistributorsPage`, `SupermarketsPage`; routes in `App.tsx`; menu items in `Header`; footer links in `Footer` (Distributors to `/distributors`, a new Supermarkets link) | 1 |
| `apps/website/src/distributorSignUp.ts` | adds `portalSignIn` beside `portalRegister` | 1 |
| `apps/website/src/aos.ts` | unchanged; the pages use `useAos()` on the items DESIGN §1 lists | 1 |
| `supabase/migrations/2026120700xx_website_answers.sql` | tables, RLS, functions, views, grants, the 12 starting answers (PRD §8) | 2 |
| `apps/admin/src/websiteAnswers/` | list, add and edit with preview, history, questions with no answer; menu item | 2 |
| `apps/website/src/components/AskCharis/` | the button, the panel, matching, live answers | 3 |
| Where To Buy page top | built separately by the Where To Buy restyle (FR-47 for that page), not in these PRs | n/a |

## 3. Data

### 3.1 `website_answers`

| Column | Type | Rule |
|---|---|---|
| `id` | uuid, primary key | chosen by the client on create, so a repeated create is the same answer |
| `question` | text | required, 3 to 120 characters, unique among all answers ignoring case and spaces |
| `other_ways` | text[] | at most 10, each 2 to 80 characters |
| `answer` | text | required, up to 600 characters; refused if it contains `₦` or a number followed by "naira" (`no_prices`, PRD FR-45) |
| `buttons` | text[] | at most 2, each one of: `become_distributor`, `distributor_sign_in`, `contact`, `contact_supermarket`, `where_to_buy`, `distributors_page`, `supermarkets_page`, `products` |
| `topic` | text | one of `distributors`, `supermarkets`, `products`, `buying`, `about`, `other` |
| `suggested_order` | smallint, null | 1 to 6; unique among answers that are on; null when not suggested |
| `active` | boolean | on or off |
| `version` | int | starts at 1, +1 on every save |
| `created_at`, `updated_at`, `created_by`, `updated_by` | | as other staff-managed tables |

### 3.2 `website_answer_events`

Append-only history, like `outlet_events`: `id`, `answer_id`, `type` (`created`, `edited`, `switched_on`, `switched_off`), `actor_id`, `at`, `changes` (old and new values of each changed field). No role may update or delete it (`private.keep_fixed`).

### 3.3 `unanswered_questions`

| Column | Rule |
|---|---|
| `text_key` (primary key) | the text in lower case with spaces collapsed |
| `text` | the text as first typed, cut to 200 characters |
| `times`, `first_at`, `last_at` | counts and dates |

Kept for 90 days: `record_unanswered` deletes rows whose `last_at` is older than that each time it runs, so no scheduled job is needed. At most 5,000 rows: a new text is dropped when the table is full (a known text still counts up). Text that looks like a phone number (7 or more digits) or an email address is never stored. Nothing about the visitor is stored.

## 4. Access

- **Signed out (the website)** gets no table or view grant. It may execute only `website_answers()` and `record_unanswered(q)`, plus Phase 2's `search_outlets` and `outlet_places`.
  - `website_answers()` is `security definer`, `stable`, read only, and returns only answers that are on: `id`, `question`, `other_ways`, `answer`, `buttons`, `topic`, `suggested_order`. It sets `Cache-Control: public, max-age=300` on success and never on an error, as the Phase 2 functions do, so a staff change shows within 5 minutes (AC-45.2).
  - `record_unanswered(q)` is `security definer` and writes only `unanswered_questions`, under the rules in §3.3. It answers `{ result: 'done' }` whether or not the text was kept, so a caller learns nothing.
  - **Load and abuse.** The database can't tell visitors apart (the website calls Supabase directly), so the limit of 10 a visitor an hour (PRD FR-46) is kept in the browser, and the table's 5,000-row cap and 200-character cut bound what anyone can write. A flood can only fill the list with junk, which staff dismiss; it can't reach other data.
- **Admins** read through `admin_website_answers`, `admin_website_answer_events` and `admin_unanswered_questions` (all `security_invoker`, `where is_admin()`), and change data only through the functions in §5.
- **Distributors** get nothing from these tables.
- ARCHITECTURE §5.3's grants list, the pgTAP grant checks (`distributors.test.sql` "signed-out visitors can call only…", `safety_rules.test.sql` "a signed-in person can call only these functions") and `check:auth`'s recorded grants gain the new functions.

## 5. Functions

Same rules as ARCHITECTURE §7 and Phase 2 §5: one transaction, lock first, check the caller after the locks, check `expected_version`, write the history, return only what the caller may read.

| Function | Caller | Does |
|---|---|---|
| `website_answers()` | anyone | §4 |
| `record_unanswered(q)` | anyone | §3.3 and §4 |
| `save_website_answer(id, fields, expected_version)` | admin | Creates when no answer has this `id`, otherwise updates. Checks every rule in §3.1. Refuses a 7th suggested answer (`too_many_suggested`) and a suggested order already taken (`order_taken`). Writes `created`, `edited`, `switched_on` or `switched_off` |
| `dismiss_unanswered(text_key)` | admin | Deletes that row. Repeating it is harmless |
| `answer_unanswered(text_key)` | admin | Returns the stored text, for Write an answer; the row is removed when the answer is saved with that text as its main question |

**How they answer**, as Phase 2: success `{ result: 'done', id, version }`; stale screen `{ result: 'stale', id, version, by, at }`; field problems as error `invalid_fields` with a detail such as `{"answer": "no_prices"}`, `{"question": "duplicate"}`, `{"suggested_order": "too_many_suggested"}`. The shared admin client maps these to the DESIGN §4.2 words.

## 6. Website details

- **Matching (PRD FR-44)**, in the browser, on the loaded answers:
  1. Price words (`price`, `cost`, `how much`, `naira`, `₦`) give the fixed price answer, before anything else.
  2. Text is lower-cased, punctuation removed and small words dropped (`the`, `a`, `an`, `is`, `do`, `i`, `how`, `what`, `can`, `you`, `your`, `my`, `to`, `of`, `for`, `in`). Each answer scores the share of its main question's and other ways' words found in the text; the best is shown if it scores at least 0.6 and at least 0.15 above the next; otherwise up to 3 answers scoring at least 0.4 are offered as "Did you mean"; otherwise no match.
  3. **Shops in a place:** if the text has "in", "near" or "around" followed by words, or is only a place, those words go to `search_outlets(q)`. A `town`, `state` or `area` answer gives the shops answer (count, up to 3 names and areas, See all shops to `/where?…`); `none` gives "We don't have shops in … yet."; anything else falls through to no match.
  4. **Products:** the list of the five product pages the website already has, each linking to its page. This is the website's own list, not the database, as the product pages themselves are (builder's choice; PRD FR-44 point 4 reads "the products on the website's product pages").
- **Unanswered:** sent once per text per visit, at most 10 an hour (browser `sessionStorage`, wrapped in try/catch so private browsing still works).
- **State:** the conversation lives in `sessionStorage` for the tab, as PRD FR-43 says. Nothing else is stored.
- **Placement:** one `AskCharis` in `App.tsx`, outside `Routes`, so it stays open across pages; hidden on `/contact`'s form only while the phone keyboard is open (DESIGN §3.1).

## 7. Admin details

Routes `/website-answers`, `/website-answers/new`, `/website-answers/:id` and `/website-answers/unanswered` (DESIGN §4), a menu item after Outlets, the usual staff layout and phone cards. The live preview reuses the website's message bubble styles copied into the admin (apps don't import from each other, CLAUDE.md).

## 8. Build order

| PR | Contains | Done when |
|---|---|---|
| 1 | The two pages, menu, footer links, `portalSignIn` | e2e at desktop and 375px (headless): every section and button, the links, no side scroll, the animation rule (only DESIGN §1's items carry `data-aos`), no prices on either page, no long dashes |
| 2 | Migration, admin section | pgTAP: every rule in §3 and §4, grants, the cap and 90 days, no prices; e2e: add, edit, switch off, suggested limit, history, dismiss, Write an answer |
| 3 | Ask Charis | e2e at desktop and 375px: open and close, keyboard, every state in DESIGN §3.4, a staff change appearing, a price question, a place with and without shops, an unmatched question recorded once, can't-load |

Each PR is reviewed by the five-reviewer review and merged when it agrees 5/5 and CI is green (owner, 6 December 2026).

## 9. Release

- The owner's answer to PRD Q5 lowers the earliest delivery to **2 days** after payment is confirmed: staff set Lead time to 2 in the admin's Settings at launch. No code change.
- `website_answers()` and the Cache-Control header are checked once more on the hosted stack, as Phase 2's functions were (ARCHITECTURE §11).
