# Where To Buy (Phase 2) — Architecture

**Status:** Draft v2, 4 December 2026. Designed, not built. v2 applies the five-reviewer review of PR #21 and the owner's decisions of 4 December 2026 (§10).
**Read with:** `docs/ARCHITECTURE.md` (the platform this builds on; every rule there still applies), `docs/phase-2/PRD.md` (what), `docs/phase-2/DESIGN.md` (screens), `docs/phase-2/mockups/` (a snapshot of the design canvas; where it differs from DESIGN.md or the PRD, those win, see the mockups README).

Everything about Phase 2 lives in `docs/phase-2/`. `docs/ARCHITECTURE.md` describes Phase 1 and is not changed by this phase. Section 9 lists what Phase 2 adds to its sections, so whoever builds Phase 2 can apply those changes there in the same pull request (CLAUDE.md: "update it in the same change").

The public website's **Where To Buy** page (`foodsfromcharis.com/where`) stops listing 11 shops typed into its code. Instead it searches the shops ("outlets") that admins publish in the staff admin. Publishing, editing or hiding a shop shows on the website within 5 minutes (**Decision**, §10), with no code change or redeploy.

## 1. How the parts connect

```mermaid
flowchart LR
  SHOPPER(["Shopper<br/>phone / desktop"]) --> WHERE["foodsfromcharis.com/where<br/>charis-website (CRA)"]
  STAFF(["Charis admin"]) --> ACCESS["Cloudflare Access"] --> OUT["Staff admin · Outlets<br/>/outlets · /outlets/towns · /outlets/types"]

  subgraph SB["Supabase (same project as the portal)"]
    PUB["search_outlets()<br/>outlet_places()<br/>security definer · stable · anon may execute"]
    ADM["save_outlet · publish_outlet · hide_outlet<br/>delete_draft_outlet · save_outlet_town · save_outlet_type<br/>close_distributor (Phase 1, extended)"]
    T[("outlets · outlet_towns · outlet_types<br/>outlet_products · outlet_events")]
    PROD[("products<br/>(Phase 1)")]
  end

  WHERE -- "GET /rest/v1/rpc/… with the publishable key<br/>no sign-in · cached 5 min" --> PUB
  OUT -- "supabase-js, admin session (aal2)" --> ADM
  PUB -- "published rows, public columns only" --> T
  ADM --> T
  T -. "products usually stocked" .-> PROD
```

Publishing and searching, end to end:

```mermaid
sequenceDiagram
  participant A as Admin (staff admin)
  participant DB as Postgres
  participant W as Website /where
  participant S as Shopper
  A->>DB: save_outlet(id, fields, product_ids, confirm_not_duplicate, expected_version)
  DB->>DB: lock admin · town · outlet · checks · write outlet + outlet_events
  A->>DB: publish_outlet(id, expected_version)
  DB->>DB: §4.1 publish rules · status = published · event
  S->>W: types "PH"
  W->>DB: GET rpc/outlet_places?q=ph (suggestions)
  W->>DB: GET rpc/search_outlets?state=rivers&town=port-harcourt
  DB-->>W: published outlets, public fields, sorted by area then name
  W-->>S: cards: call · get directions · usually stocks
```

## 2. What changes where

| Part | Change |
|---|---|
| `charis-website` | `/where` keeps its route, header and hero. The hard-coded `Distributor` cards are replaced by a search box, place chips, filters and cards read from the two public functions with plain `fetch` (no new library). Two build variables, `REACT_APP_SUPABASE_URL` and `REACT_APP_SUPABASE_ANON_KEY` (the publishable key, public by design), checked at build time (§8.1). The old list is removed in the same release |
| `apps/admin` | New `src/outlets/` with the routes in §6 and an **Outlets** group in the side nav |
| `supabase/migrations` | One migration for the tables, grants, functions and the `close_distributor` change below, with its pgTAP tests. A second, data-only migration loads today's 11 shops as drafts (§3.2) |
| `apps/portal` | No change |
| `packages/shared` | `lib/database.types.ts` is regenerated after the migration (Phase 1 §4.3). No other change: the website shares no code with the platform (ARCHITECTURE §2); it copies the card styles from DESIGN.md |
| `tests/e2e/website/` (this repo) | The website journeys (§7), run by Playwright against a local build of `charis-website` (§7.1) |

## 3. Data

| Table | Columns |
|---|---|
| `outlet_towns` | `id`, `state` (must be a state in `locations`), `name`, `slug` (unique per state, set at creation and never changed by a rename), `aliases text[]` (e.g. `PH`, `PHC`), `active`, `version`, timestamps |
| `outlet_types` | `id`, `name` (unique), `slug` (unique, set at creation, never changed), `sort_order`, `retired`, `version` |
| `outlets` | `id` (chosen by the client on create, §5), `name`, `branch_label`, `type_id`, `description` (≤ 120), `town_id`, `area`, `address`, `phone_e164`, `whatsapp_e164`, `email`, `web_url`, `status` (`draft` / `published` / `hidden`), `hidden_reason`, `distributor_id` (nullable), `internal_note`, `published_at`, `ever_published`, `version`, timestamps |
| `outlet_products` | `outlet_id`, `product_id` (Phase 1 `products`), primary key on both |
| `outlet_events` | append-only: `id`, `outlet_id` (not a foreign key, so events outlive a deleted draft), `type` (`created`, `edited`, `published`, `hidden`, `deleted`), `actor_id`, `at`, `changes jsonb` (field: old, new; for `deleted`, every last value), `reason`, `confirmed_not_duplicate` |

**State slugs** are derived from the fixed state names in `locations` (lower case, spaces to hyphens: `rivers`, `akwa-ibom`, `fct`) and never change.

### 3.1 Rules every row keeps

Table `check` constraints hold whatever writes the row, including the data migration:

- `phone_e164` and `whatsapp_e164` match `^\+234[0-9]{10}$`; `description` ≤ 120; `email` is a plain address (one `@`, a dot in the domain, ≤ 254); `web_url` starts with `https://`, has a host, ≤ 300; names, branch labels, area and address are trimmed and ≤ 160 / 80 / 80 / 300.
- A published outlet has a non-blank name, type, town and address, and an address with no map code (§4.1).
- `ever_published` is true once an outlet has been published, and never goes back.

The checks that need other rows (the town is active, the type is not retired, the duplicate rule) are made by the functions (§5).

- **Why towns are not `locations`.** Shoppers search by town, and a town does not match one LGA: shops people call "Port Harcourt" sit in both Port Harcourt and Obio/Akpor LGAs. `outlet_towns` is the list shoppers search; its state is checked against `locations` so spellings stay the same as the portal's. Town names repeat across states (Surulere in Lagos and Oyo), so a town is always addressed by state and town together.
- **No map positions (Decision).** Directions open a map search for the shop's name and written address, so an address containing a map code such as `RXF5+FVR` cannot be published (§4.1).
- **Phones** are stored as `+234…`; the website shows them as `0806 917 5834`.
- **Products (Decision, 4 Dec 2026).** Admins decide by hand which Charis products each shop usually sells: any product in `products` can be ticked. There is no separate "sold to the public" setting.
- **Linked distributors.** The link (`distributor_id`) lets admins see which shops are Charis distributors. A distributor's portal profile is never copied or shown: linking fills only the business name, and only if the field is empty. Their contact name, phone, email and delivery address belong to the account (Phase 1 privacy notice) and are never copied. Closing the linked account hides the shop (§5, Decision D4).

```mermaid
erDiagram
  OUTLET_TOWNS ||--o{ OUTLETS : "located in"
  OUTLET_TYPES ||--o{ OUTLETS : "kind of"
  OUTLETS ||--o{ OUTLET_PRODUCTS : "usually stocks"
  PRODUCTS ||--o{ OUTLET_PRODUCTS : "listed as"
  OUTLETS ||--o{ OUTLET_EVENTS : "history"
  DISTRIBUTORS |o--o{ OUTLETS : "may be linked"
```

### 3.2 The data migration

A data-only migration inserts the starting outlet types (Supermarket, Grocery store, Charis distributor, Pharmacy, Open market, Other; **Decision**), the town Port Harcourt in Rivers with the other names `PH`, `PHC` and `Port-Harcourt`, and today's 11 shops as **drafts**, with an `outlet_events` row `created` by "Imported from the old page". Each row is cleaned on the way in: names trimmed, the placeholder description and the "-" phone stored as null, and Charis's own email on Chanrais left out.

| Shop | Type | Branch label | Area | Address | Phone |
|---|---|---|---|---|---|
| Next Cash and Carry Supermarket | Supermarket | | Trans Amadi | Behind Pabod Brewery, Oginigba | 0705 784 8364 |
| Nextime Supermarket | Supermarket | | Rumueme | Lenu Plaza, Sani Abacha Road, GRA Phase 3 | 0702 500 2009 |
| Livinchun Supermarket | Supermarket | | Trans Amadi | Opposite Oando, 181 Peter Odili Road | — |
| Chanrais Supermarket | Supermarket | | New GRA | 13 Port Harcourt–Aba Expressway | 0816 771 7359 |
| Kitchen World | Grocery store | | Abuloma | 1 Damiete Drive | 0902 600 0840 |
| Afor Market PHC | Other | | Peter Odili Road | 1 Lydia Abam Close | 0818 852 4117 |
| Wide Choice Supermarket | Supermarket | Ada-George Road | Rumuochita | Plot 170, Ada-George Road | 0806 917 5834 |
| Wide Choice Supermarket | Supermarket | Rumuepirikom | Rumuepirikom | RXF5+FVR, Rumuepirikom | 0806 917 5834 |
| Nengi Bio Super Market & Services Ltd | Grocery store | | Elekahia | 7 Rumukalagbor Road, off Elekahia Waterlines, Link Road | 0806 793 6230 |
| Wincare Supermarket | Supermarket | | Elekahia | Plot 2B, 4th Street, Elekahia Housing Estate | 0803 668 7187 |
| Maryland Supermarket | Grocery store | | Eneka | V2R6+2PJ, Eneka Link Road | — |

Descriptions are carried over as they are today ("General store", "Nigeria's finest hypermart", …) except the placeholder. Types and areas are a first sort from today's text; admins check every row before publishing. **Nine pass the publish rules as loaded; the two Wide Choice Rumuepirikom and Maryland rows are refused for their map codes and stay drafts (Decision D3: the page goes live with nine).**

## 4. Access

- **Signed out (the website) reads nothing directly.** `anon` gets no table or view grant for any outlet table; it may only execute `search_outlets` and `outlet_places`. These are `security definer`, `stable`, read only, and return only: name, branch label, type, description, area, address, town, state, phone, WhatsApp, email, web address and product names, for outlets that are **published**, in an **active** town. Drafts, hidden outlets, `internal_note`, `hidden_reason`, `distributor_id`, versions and events never leave the database.
- **Caching (Decision, 4 Dec 2026: within 5 minutes).** On success both public functions set `Cache-Control: public, max-age=300` through PostgREST's `response.headers`; an error is never cached, so "Try again" (AC-22.5) reaches the database. Before building the website on it, the header is proved on the local stack: a GET call returns it, and a call with the database stopped does not (§7). They limit `q` to 60 characters and return at most 200 outlets, plus the true total so the page can say when a list is cut.
- **Load.** Expected traffic is small (one search per visitor, a few hundred a day at most). The functions run under `anon`'s statement timeout, which stays at Supabase's default and is one of `check:auth`'s recorded values. If the Supabase usage email or the uptime check shows abuse, the lead developer puts a Cloudflare route with a rate limit in front of the two calls; nothing is built for this in advance.
- **Admins** (the one staff role, ARCHITECTURE §5.2) read the tables through `admin_outlet_list` (`security_invoker`, `where is_admin()`) and change them only through the functions in §5. There is no outlet-specific role (**Decision**: every staff account can manage the list).
- `outlet_events` is append-only: no role has `update` or `delete` on it, and a trigger refuses both.
- Distributors get nothing from these tables.
- The ARCHITECTURE §5.3 grants list gains the two `anon` functions and the admin functions, and the pgTAP grant check and `check:auth`'s recorded grants cover them (§9). The ARCHITECTURE §11.1 smoke check's "except reading `locations`" becomes "except reading `locations` and calling the two outlet search functions".

### 4.1 Publish rules

One check, `private.outlet_publish_problems(outlet)`, lists what stops an outlet being public. `publish_outlet` refuses while it lists anything, and so does `save_outlet` on a published outlet (an edit cannot take a live shop below the rules):

- name, type, town or street address missing;
- the address **contains** a map code (a plus code such as `RXF5+FVR` anywhere in it, not only on its own);
- the town is inactive, or the type is retired.

The refusal lists every problem, so the form can show them all (DESIGN §3.2).

## 5. Functions

Same rules as ARCHITECTURE §7: one transaction, lock first, check the caller after the locks, check `expected_version`, write `outlet_events`, return only what the caller may read.

**Lock order:** the caller's `admins` row (`for share`), then the distributor (only `close_distributor`), then the town, then the outlet. Outlet functions lock the outlet's town (old and new, in id order, when it moves) `for share`; `save_outlet_town` locks the town `for update`. So a town cannot be made inactive while an outlet is being published or moved into it. **Repeats:** as in ARCHITECTURE §7.2, a stale `expected_version`, including a repeat of the caller's own successful call, changes nothing and returns the current state with who changed it last; the screen shows "Saved" when the last change was the caller's.

| Function | Caller | Does | PRD (phase 2) |
|---|---|---|---|
| `search_outlets(q, state, town, type, product, name)` | anyone | `state`, `town` and `type` are slugs, `product` a product id. Normalises `q` (case, spaces, `.` and `-`) and matches it against every **active** town's name and other names, the state names and, as a last resort, outlet names. Returns the matched place (or "not recognised"), the outlets sorted by area then name (no area last), type and product counts for the filters, the total, and, when a recognised town has none but its state does, the state's outlets with `fallback = true` | FR-20–23 |
| `outlet_places(q)` | anyone | With no `q`: towns and states with at least one published outlet, with counts, for the state list and browse chips. With `q` (2+ characters): the same list filtered by the same normalisation and other names as `search_outlets`, for suggestions | AC-20.4, AC-22.6 |
| `save_outlet(id, fields, product_ids, confirm_not_duplicate, expected_version)` | admin | Creates when no outlet has this `id` (the client chooses it, so a repeated create returns the same draft), otherwise updates. Checks formats (§3.1). If another outlet in the same town has the same name and neither has a branch label, refuses unless `confirm_not_duplicate` is true, and records the confirmation in the event. On a published outlet, also refuses anything `outlet_publish_problems` lists. Records each changed field, old and new, in one event. When `distributor_id` is newly set and the name is empty, fills the distributor's business name only | FR-25 |
| `publish_outlet(id, expected_version)` | admin | Draft or hidden → published; sets `ever_published`. Refuses with the list from §4.1. Does not re-run the duplicate rule (it was settled on save) | FR-26 |
| `hide_outlet(id, expected_version, reason)` | admin | Published → hidden; reason required, from the list in DESIGN §3.2 or "Other" with text | FR-26 |
| `delete_draft_outlet(id, expected_version)` | admin | Only if `ever_published` is false. Deletes the outlet and its products; writes a `deleted` event holding every last value. Its history stays | AC-26.5, AC-27.3 |
| `save_outlet_town(id, state, name, aliases, active, expected_version)` | admin | Name unique in its state; slug set on create only; refuses to deactivate a town with published outlets | FR-28 |
| `save_outlet_type(id, name, sort_order, retired, expected_version)` | admin | Add, rename, reorder, retire. A type is never deleted; a retired type is not offered for new outlets and cannot be published (§4.1) | FR-28 |
| `close_distributor` (Phase 1, extended) | admin | As today, and in the same transaction hides every published outlet linked to that account, with the reason "Distributor account closed" and an event. Reopening the account does not republish them; admins do that by hand (**Decision D4**) | §5.5 |

Changes to `outlet_towns` and `outlet_types` are recorded by the existing `private.record_history` trigger in `settings_history`, as Phase 1 does for catalogue and settings.

## 6. Admin screens

| Route | Screen (canvas) |
|---|---|
| `/outlets` | List with status tabs and counts, search, state, town and type filters, "Missing: …" on drafts (publish blockers only), last changed (date and person), the branch label, or the address when there is none, under the name, "View on website" (AdminOutlets, AdminPhone) |
| `/outlets/new`, `/outlets/:id` | Form with a live preview of the public card; Save draft, Save and publish, Hide from website with a reason; History tab (AdminForm, AdminHistory). Buttons are disabled while a call is in flight (ARCHITECTURE §4.4) |
| `/outlets/towns`, `/outlets/types` | Towns with other names; outlet types (AdminTowns) |

A stale save is shown as "Changed by … at …, reload", with the typed changes listed so they aren't lost (ARCHITECTURE §7.2's pattern).

## 7. Tests

A table in `tests/README.md` maps every Phase 2 acceptance criterion (FR-20 to FR-28) to a check here or a named manual step, as for Phase 1 (ARCHITECTURE §12).

- **pgTAP:**
  - `anon` and a distributor can call the two public functions and nothing else on these tables; drafts, hidden outlets, inactive towns and every admin-only column never appear in either function's result; every admin function refused without `aal2`.
  - Publish refuses each missing item, an address that is a map code and one that contains a map code, an inactive town and a retired type. `save_outlet` on a published outlet refuses the same, and a draft may be saved incomplete.
  - Status changes: publish of an already-published outlet, hide of a draft, re-publish of a hidden one, delete of a published or hidden outlet (refused), delete of a draft (history kept, `deleted` event).
  - No role can update or delete `outlet_events`.
  - Duplicate rule: unlabelled refused, labelled saved, confirmed saved and recorded.
  - Repeats: the same create `id` twice gives one draft; stale versions refused; a repeat of one's own save returns the current state.
  - Boundaries: description 120 and 121, `q` 60 and 61, 200 and 201 outlets (total still right), `web_url` without `https://` and `javascript:` refused, phone formats.
  - Search: aliases, case and punctuation match; two same-named towns in different states stay apart; a town renamed keeps its slug; the state fallback; a recognised town with no shops versus a place not recognised; sort order; type and product filters.
  - `close_distributor` hides linked published outlets; a town in use cannot be deactivated (AC-28.2); a retired type is not offered and cannot be published (AC-28.5).
  - Town and type changes land in `settings_history`.
- **Concurrency** (added to ARCHITECTURE §12's list): deactivate a town against publishing into it, and against moving an outlet into it; two saves on one outlet; close a distributor against publishing its linked outlet.
- **Cache:** on the local stack, a GET to each public function returns `Cache-Control: public, max-age=300`, and an error response does not.
- **Playwright, website** (`tests/e2e/website/`, 375 px and desktop): browse chips, type-ahead with the keyboard, shared result address and Back, type and product filters, town fallback, nothing found, a name with "&" in the directions link, the database stopped (friendly error, rest of page works). Each publish-then-view check uses a fresh browser context, so the 5-minute cache does not hide the change.
- **Playwright, admin:** add town, add outlet, duplicate warning, publish blocked then passed, appears on the website, hide with reason, history, stale save, double press on Save draft.
- **Data migration:** loads 11 drafts in Port Harcourt; exactly 9 pass the publish rules and the 2 map-code addresses are refused.

### 7.1 Where the website tests run

The website is a separate repo with no tests of its own. Its journeys live in this repo under `tests/e2e/website/`, as a third Playwright project that serves a production build of `charis-website` from a sibling checkout (`../charis-website`, or the path in `WEBSITE_DIR`) against the local stack. In CI, the browser job also checks out `charis-foods/charis-website` with a read-only token and runs them. This is new CI work and is listed in §9.

## 8. Build and release order

| Step | What |
|---|---|
| 1 | Migration, grants, functions and pgTAP tests (local); prove the cache header (§7) |
| 2 | Admin Outlets screens and their Playwright tests (local) |
| 3 | Website `/where` against the local stack: `npm start` in `charis-website` with `.env.local` pointing at `127.0.0.1:54321`; website Playwright tests (§7.1) |
| 4 | After Phase 1's production project exists (ARCHITECTURE §11.1): `supabase db push` |
| 5 | Release the admin app through Phase 1's release flow, so the Outlets screens are live |
| 6 | Admins check the 11 imported shops in production, tick products and publish the nine that pass. **Gate:** `outlet_places` in production returns Port Harcourt with 9 outlets |
| 7 | Release the website change with the two build variables; check `/where` at 375 px and desktop against production |
| 8 | Extend the uptime check (§8.2) and run `check:auth` |

Phase 2 needs the production database, so it cannot go live before Phase 1's launch. It can be built at any time before then.

**Rollback.** A bad migration is fixed forward with a new migration, as in Phase 1. A bad website release is undone by redeploying the previous website build from the host; the old hard-coded list is still in that build and in git.

### 8.1 Website configuration

| Variable | Source | Local | Production | If missing |
|---|---|---|---|---|
| `REACT_APP_SUPABASE_URL` | website host's settings | `http://127.0.0.1:54321` in `.env.local` (git-ignored) | the production project's `https://` URL | the build stops |
| `REACT_APP_SUPABASE_ANON_KEY` | website host's settings | local publishable key in `.env.local` | production publishable key | the build stops |

Create React App puts a missing variable into the page as `undefined` without complaint, so a small `prebuild` script in `charis-website` stops the build unless both are set and, outside localhost, the URL starts with `https://`. `.env.example` lists the names only.

### 8.2 Noticing problems

An empty Where To Buy page looks like a normal "no shops" state, so the uptime check (ARCHITECTURE §11.1, "When something breaks") gains one keyword check: `outlet_places` in production must return at least one place. It emails the uptime owner and cover. Phase 1's failure table gains a row: "Where To Buy empty or failing | website shows no shops or the error state | uptime keyword check | check the last outlet changes and grants; republish or fix forward". After a database restore, admins re-check published and hidden outlets, since changes after the backup are lost.

## 9. Additions to the main architecture

When Phase 2 is built, these go into `docs/ARCHITECTURE.md` (and the files named) in the same pull request.

| Section | Addition |
|---|---|
| Intro | A line saying Phase 2 adds the website's Where To Buy page, reading the same database (this file) |
| §2 System context | The diagram below; "How the sites connect" notes the website's Where To Buy page |
| §3 Repository layout | `docs/phase-2/`; `apps/admin/src/outlets/`; `tests/e2e/website/` |
| §4.2 Staff admin | The routes in §6 |
| §5.1 Closing | `close_distributor` also hides the account's linked outlets (§5) |
| §5.3 Access rules | One row for the five outlet tables (§4); `anon` may also execute `search_outlets` and `outlet_places`; `outlet_events` append-only |
| §6.1 Tables | The tables in §3, and `outlet_towns` and `outlet_types` in the `settings_history` trigger list |
| §7 Functions | The functions in §5 |
| §7 Removing personal data | Also check `outlets` (contact fields of a shop the person runs) and `outlet_events.changes` |
| §7.2 Concurrency and repeats | The lock order in §5 |
| §8 Backups | The post-restore re-check of outlets (§8.2) |
| §11.1 Launch | Step 3 uptime check gains the keyword check (§8.2); step 7's anonymous-call check also allows the two outlet search functions; the failure table gains the Where To Buy row; the config table gains §8.1 |
| §11.1 `check:auth` | Its recorded grants gain the two `anon` functions and the admin functions; its recorded settings include `anon`'s statement timeout |
| §12 Testing | The grant matrix and "every table in §6.1 appears in §5.3" check cover the outlet tables; the concurrency list gains §7's cases; `tests/README.md` gains the Phase 2 AC map; the browser job checks out `charis-website` (§7.1) |
| §13 Build order | Stage 8, Phase 2 (§8 here) |
| §14 Decisions | The table in §10 |
| `CLAUDE.md` | "Read first" points to `docs/phase-2/` |

System context with Phase 2:

```mermaid
flowchart LR
  subgraph Public["Public website (separate release)"]
    WEB["foodsfromcharis.com<br/>React (CRA) · charis-website repo"]
    WHERE["/where · Where To Buy"]
  end

  subgraph Platform["charis-platform repo"]
    PORTAL["Distributor portal<br/>distributors.foodsfromcharis.com"]
    ADMIN["Staff admin<br/>admin.foodsfromcharis.com<br/>+ Outlets"]
  end

  ACCESS["Cloudflare Access"]

  subgraph SB["Supabase (one project per environment)"]
    AUTH["Auth"]
    DB["Postgres<br/>tables · RLS · RPC functions<br/>incl. outlets"]
    ST["Storage"]
    EF["Edge Functions"]
  end

  SHOPPER(["Shopper"]) --> WHERE
  DIST(["Distributor"]) --> PORTAL
  STAFF(["Charis admin"]) --> ACCESS --> ADMIN
  WEB -- "Become a distributor / Sign in links" --> PORTAL
  WHERE -- "search_outlets · outlet_places<br/>publishable key, no sign-in" --> DB
  PORTAL -- "supabase-js, distributor session" --> AUTH & DB & ST
  ADMIN -- "supabase-js, admin session (aal2)" --> AUTH & DB & ST
  PORTAL & ADMIN --> EF
  EF --> DB
```

## 10. Decisions

Decided by the project owner, 3 and 4 December 2026:

| Decision | Where |
|---|---|
| Every staff account (admin) can add, edit, publish and hide outlets, towns and outlet types; no separate role | §4 |
| Shops can be listed without asking them first | §3 |
| Each outlet shows the Charis products it usually stocks, with a filter | §3, §5 |
| Results are sorted by area, then name | §5 |
| No map positions; directions use the written address | §3 |
| Admins check listings are still correct; no automatic reminders | PRD §9 |
| All Phase 2 documents live in `docs/phase-2/` | this file |
| **4 Dec 2026, D1:** admins tick, shop by shop, any Charis product the shop sells; there is no "sold to the public" product setting | §3 |
| **4 Dec 2026, D2:** one staff member can publish alone | §5 |
| **4 Dec 2026, D2:** only drafts never published can be deleted, and their history is kept | §5 |
| **4 Dec 2026, D2:** website changes show within 5 minutes | §4 |
| **4 Dec 2026, D2:** shoppers can also search by shop name | §5 |
| **4 Dec 2026, D2:** starting outlet types are Supermarket, Grocery store, Charis distributor, Pharmacy, Open market, Other | §3.2 |
| **4 Dec 2026, D3:** the page goes live with the nine shops that pass; the two with map-code addresses stay drafts until real addresses are found | §3.2, §8 |
| **4 Dec 2026, D4:** closing a distributor's account hides its linked shops; reopening does not republish them | §5 |
