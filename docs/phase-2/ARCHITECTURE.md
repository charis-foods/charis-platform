# Where To Buy (Phase 2) — Architecture

**Status:** Draft v5, 5 December 2026. Step 1 (database) built in PR #23; step 2 (admin Outlets screens) built in PR #24; step 3 (website page in charis-website PR #1, kept as a draft until §8 step 7; its browser tests and CI job in PR #25) built. v5: the step 3 rows of §9 applied to `docs/ARCHITECTURE.md` v18, and the owner's decisions of 5 December 2026. v4 records PR #24's changes: `outlet_town_live` and the town-correction rule, `move_outlet_type`, the hide-reason list, name locks and the duplicate-confirmation rule. v2 applied the five-reviewer review of PR #21 and the owner's decisions of 4 December 2026 (§10); v3 applies the second review and the owner's later answers that day (distributor links and closing, switched-off products, email and website on the card).
**Read with:** `docs/ARCHITECTURE.md` (the platform this builds on; every rule there still applies), `docs/phase-2/PRD.md` (what), `docs/phase-2/DESIGN.md` (screens), `docs/phase-2/mockups/` (a snapshot of the design canvas; where it differs from DESIGN.md or the PRD, those win, see the mockups README).

Everything about Phase 2 lives in `docs/phase-2/`. `docs/ARCHITECTURE.md` describes the platform; Section 9 lists what Phase 2 adds to it, and marks which additions were applied with the database (step 1) and which come with the admin screens (step 2) and the website (step 3).

The public website's **Where To Buy** page (`foodsfromcharis.com/where`) stops listing 11 shops typed into its code. Instead it searches the shops ("outlets") that admins publish in the staff admin. Publishing, editing or hiding a shop shows on the website within 5 minutes (**Decision**, §10), with no code change or redeploy.

## 1. How the parts connect

```mermaid
flowchart LR
  SHOPPER(["Shopper<br/>phone / desktop"]) --> WHERE["foodsfromcharis.com/where<br/>charis-website (CRA)"]
  STAFF(["Charis admin"]) --> ACCESS["Cloudflare Access"] --> OUT["Staff admin · Outlets<br/>/outlets · /outlets/towns · /outlets/types"]

  subgraph SB["Supabase (same project as the portal)"]
    PUB["search_outlets()<br/>outlet_places()<br/>security definer · stable · anon may execute"]
    ADM["save_outlet · publish_outlet · hide_outlet<br/>delete_draft_outlet · save_outlet_town · save_outlet_type<br/>move_outlet_type<br/>close_distributor (Phase 1, extended)"]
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
  DB->>DB: lock admin · distributor · type · town · outlet · checks · write outlet + outlet_events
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
| `supabase/migrations` | `20261204000100` for the tables, grants, functions and the `close_distributor` change below, with its pgTAP tests. `20261204000200`, data only, loads today's 11 shops as drafts (§3.2). `20261204000300` to `20261204000500` add the admin step's changes (PR #24): neighbourhood suggestions, `move_outlet_type`, hide reasons, name locks, the duplicate confirmation rule and `outlet_town_live` |
| `apps/portal` | No change |
| `packages/shared` | `lib/database.types.ts` is regenerated after the migration (Phase 1 §4.3). No other change: the website shares no code with the platform (ARCHITECTURE §2); it copies the card styles from DESIGN.md |
| `tests/e2e/website/` (this repo) | The website journeys (§7), run by Playwright against a local build of `charis-website` (§7.1) |

## 3. Data

| Table | Columns |
|---|---|
| `outlet_towns` | `id`, `state` (must be a state in `locations`), `name`, `slug` (unique per state; follows the name, and the state can be corrected, until a shop in the town has been on the website; fixed after that, AC-28.1), `aliases text[]` (e.g. `PH`, `PHC`), `active`, `version`, timestamps |
| `outlet_town_live` | `town_id` (primary key), `at`: a town whose shop has been on the website. Added by a trigger when an outlet is published there and never removed; kept apart from `outlet_towns` so two first publishes in one town do not lock each other (PR #24). Staff read it; nothing writes it from the browser |
| `outlet_types` | `id`, `name` (unique), `slug` (unique, set at creation, never changed), `sort_order`, `retired`, `version` |
| `outlets` | `id` (chosen by the client on create, §5), `name`, `branch_label`, `type_id`, `description` (≤ 120), `town_id`, `area`, `address`, `phone_e164`, `whatsapp_e164`, `email`, `web_url`, `status` (`draft` / `published` / `hidden`), `hidden_reason`, `distributor_id` (nullable), `internal_note`, `published_at`, `ever_published`, `version`, timestamps |
| `outlet_products` | `outlet_id`, `product_id` (Phase 1 `products`), primary key on both |
| `outlet_events` | append-only: `id`, `outlet_id` (not a foreign key, so events outlive a deleted draft), `type` (`created`, `edited`, `published`, `hidden`, `deleted`, `linked`, `unlinked`), `actor_id`, `at`, `changes jsonb` (field: old, new; for `deleted`, every last value), `reason`, `confirmed_not_duplicate` |

**State slugs** are derived from the fixed state names in `locations` (lower case, spaces to hyphens: `rivers`, `akwa-ibom`, `fct`) and never change.

### 3.1 Rules every row keeps

Table `check` constraints hold whatever writes the row, including the data migration:

- `phone_e164` and `whatsapp_e164` match `^\+234[1-9][0-9]{9}$`; `description` ≤ 120; `email` is a plain address (one `@`, a dot in the domain, ≤ 254); `web_url` starts with `https://`, has a host, ≤ 300; names, branch labels, area and address are trimmed and ≤ 160 / 80 / 80 / 300.
- A published outlet has a non-blank name, type, town and address, and an address with no map code (§4.1). A **map code** is a Google plus code: 4 to 8 characters from `23456789CFGHJMPQRVWX`, a `+`, then 2 or 3 more (`[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3}`, case-insensitive, anywhere in the address). An ordinary "+" such as "Km 4+200" is not one.
- `ever_published` is true once an outlet has been published, and never goes back.

The checks that need other rows (the town is active, the type is not retired, the duplicate rule, a newly linked account is approved) are made by the functions (§5).

- **Why towns are not `locations`.** Shoppers search by town, and a town does not match one LGA: shops people call "Port Harcourt" sit in both Port Harcourt and Obio/Akpor LGAs. `outlet_towns` is the list shoppers search; its state is checked against `locations` so spellings stay the same as the portal's. Town names repeat across states (Surulere in Lagos and Oyo), so a town is always addressed by state and town together.
- **No map positions (Decision).** Directions open a map search for the shop's name and written address, so an address containing a map code such as `RXF5+FVR` cannot be published (§4.1).
- **Phones** are stored as `+234…`; the website shows them as `0806 917 5834`.
- **Products (Decision, 4 Dec 2026).** Admins decide by hand which Charis products each shop usually sells: any product in `products` can be ticked. There is no separate "sold to the public" setting. The public functions show only products that are currently `active`; a tick on a switched-off product is kept and shows again when the product is switched back on (**Decision**, 4 Dec 2026).
- **Linked distributors (Decision, 4 Dec 2026).** The link (`distributor_id`) lets admins see which shops are Charis distributors. Staff can link a shop to a distributor at any time, as long as that account is **approved** (not pending, declined or closed), and remove the link at any time. A distributor's portal profile is never copied or shown: linking fills only the business name, and only if the field is empty. Their contact name, phone, email and delivery address belong to the account (Phase 1 privacy notice) and are never copied. When an account is closed, staff choose whether its linked shops are hidden or left up (§5).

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
| Nextime Supermarket | Supermarket | | Rumueme | Lenu Plaza, Sani Abacha Road, GRA Phase 111 | 0702 500 2009 |
| Livinchun Supermarket | Supermarket | | Trans Amadi | Opposite Oando, 181 Peter Odili Road | — |
| Chanrais Supermarket | Supermarket | | New GRA | 13 Port Harcourt–Aba Expressway | 0816 771 7359 |
| Kitchen World | Grocery store | | Abuloma | 1 Damiete Drive | 0902 600 0840 |
| Afor Market PHC | Other | | Peter Odili Road | 1 Lydia Abam Close | 0818 852 4117 |
| Wide Choice Supermarket | Supermarket | Ada-George Road | Rumuochita | Plot 170, Ada-George Road | 0806 917 5834 |
| Wide Choice Supermarket | Supermarket | Rumuepirikom | Rumuepirikom | RXF5+FVR, Rumuepirikom | 0806 917 5834 |
| Nengi Bio Super Market & Services Ltd | Grocery store | | Elekahia | 7 Rumukalagbor Road, off Elekahia Waterlines, Link Road | 0806 793 6230 |
| Wincare Supermarket | Supermarket | | Elekahia | Plot 2B, 4th Street, Elekahia Housing Estate | 0803 668 7187 |
| Maryland Supermarket | Grocery store | | Eneka | V2R6+2PJ, Eneka Link Road | — |

Descriptions are carried over as they are today ("General store", "Nigeria's finest hypermart", …) except the placeholder. Addresses keep today's wording apart from postcodes, case and punctuation (for example "GRA Phase 111" stays as it is). Types and areas are a first sort from today's text; admins check every row before publishing. **Nine pass the publish rules as loaded; the two Wide Choice Rumuepirikom and Maryland rows are refused for their map codes and stay drafts (Decision D3: the page goes live with nine).**

## 4. Access

- **Signed out (the website) reads nothing directly.** `anon` gets no table or view grant for any outlet table; it may only execute `search_outlets` and `outlet_places`. These are `security definer`, `stable`, read only, and return only: name, branch label, type, description, area, address, town, state, phone, WhatsApp, email, web address and the names of ticked products that are `active`, for outlets that are **published**, in an **active** town. Drafts, hidden outlets, `internal_note`, `hidden_reason`, `distributor_id`, versions and events never leave the database.
- **Caching (Decision, 4 Dec 2026: within 5 minutes).** On success both public functions set `Cache-Control: public, max-age=300` through PostgREST's `response.headers`; an error is never cached, so "Try again" (AC-22.5) reaches the database. Before building the website on it, the header is proved on the local stack: a GET call returns it, and an error response does not (§7). It is checked once more against production at release (§8 step 7). They limit `q` to 60 characters and return at most 200 outlets, plus the true total so the page can say when a list is cut.
- **Load.** Expected traffic is small (one search per visitor, a few hundred a day at most). The functions run under `anon`'s statement timeout, which stays at Supabase's default and is one of `check:auth`'s recorded values. The website calls the Supabase project URL directly, so nothing can sit in front of it. If the Supabase usage email or slow portal and admin screens show the two calls being abused, the stop is a one-line migration that revokes `anon`'s execute on both functions: the lead developer writes and pushes it (minutes, the normal `db push`), the Where To Buy page then shows its "couldn't load shops" state with the Contact link (AC-22.5), and the rest of the platform is unaffected. Execute is granted back by another migration once the traffic stops. Nothing more is built in advance.
- **Admins** (the one staff role, ARCHITECTURE §5.2) read outlets through `admin_outlet_list` and history through `admin_outlet_events` (both `security_invoker`, `where is_admin()`), read town and type history from `settings_history` as Phase 1 admins already do, and change the tables only through the functions in §5. There is no outlet-specific role (**Decision**: every staff account can manage the list).
- `outlet_events` is append-only: no role has `update` or `delete` on it, and Phase 1's `private.keep_fixed` trigger refuses both. Its one exception is Phase 1's owner-only personal-data removal step (`charis.personal_data_removal` set by the `postgres` user, ARCHITECTURE §7), so a private number typed in by mistake can be removed from history on request.
- Distributors get nothing from these tables.
- The ARCHITECTURE §5.3 grants list gains the two `anon` functions and the admin functions, and the pgTAP grant check and `check:auth`'s recorded grants cover them (§9). The ARCHITECTURE §11.1 smoke check's "except reading `locations`" becomes "except reading `locations` and calling the two outlet search functions".

- `outlet_town_live`: staff read it (RLS `admin_read`); nothing writes it from the browser. The `mark_town_live` trigger adds a row when an outlet is published in a town, and no function removes one.

### 4.1 Publish rules

One check, `public.outlet_problems(outlet)` (callable by staff, so the admin list can show it too), lists what stops an outlet being public, as codes. `publish_outlet` refuses while it lists anything, and so does `save_outlet` on a published outlet (an edit cannot take a live shop below the rules):

| Problem (code) | Words shown to staff |
|---|---|
| Name missing (`name_missing`) | "Add the business name." |
| Type missing (`type_missing`) | "Choose an outlet type." |
| Town missing (`town_missing`) | "Choose a town." |
| Street address missing (`address_missing`) | "Add the street address." |
| Address contains a map code, §3.1 (`address_map_code`) | "The address has a map code in it. Type the address as you'd give it to a driver." |
| Town inactive (`town_inactive`) | "Port Harcourt is inactive. Choose an active town." |
| Type retired (`type_retired`) | "Open market is retired. Choose another type." |

The refusal (`publish_blocked`, with the codes) lists every problem, so the form can show them all (DESIGN §3.2). A linked account's status is not a publish rule (**Decision**, 4 Dec 2026): staff may publish a shop at any time, even when its linked account has since been closed. The admin list notes "Linked account closed" on such a shop so nobody is surprised (§6).

## 5. Functions

Same rules as ARCHITECTURE §7: one transaction, lock first, check the caller after the locks, check `expected_version`, write `outlet_events`, return only what the caller may read.

**Lock order:** the caller's `admins` row (`for share`), then the distributor, then the outlet type, then the town, then the outlet. Outlet functions lock what the outlet points at `for share`: the linked distributor (old and new), the type (old and new) and the town (old and new), each pair in id order; `close_distributor` locks the distributor `for update`, `save_outlet_type` the type and `save_outlet_town` the town. So a town cannot be made inactive, or a type retired, while an outlet is being published or moved into it, and a link cannot be made to an account that is being closed.

**Repeats:** saves of the same outlet, town or type id take a transaction lock on that id first, so a double press or a resend waits for the first call and is then answered as a repeat; saves of the same name in the same town also wait for each other, so the duplicate rule cannot be raced. Town saves likewise wait on the same name in the same state, and type saves on the same name, so a second staff member adding the same name at the same moment is told it is taken (added in PR #24). As in ARCHITECTURE §7.2, a stale `expected_version` changes nothing and returns the current state with who changed it last. The screen shows "Saved" only when the last change was the caller's **and** the fields and products sent equal the current row (a true repeat). Any other stale save is shown as stale, with the typed changes listed (§6). In the same way, pressing Publish or Hide again after a lost answer is answered as done when the outlet already has that status and the last event is the caller's (for Hide, with the same reason); otherwise it is stale. A new outlet whose first save went through but whose answer was lost moves to the saved draft, keeping the later typed changes for the staff member to save (PR #24).

| Function | Caller | Does | PRD (phase 2) |
|---|---|---|---|
| `search_outlets(q, state, town, name, area, type, product)` | anyone | `state`, `town`, `area` and `type` are slugs, `product` a product id, `name` a shop name. Normalises `q` and `name` (case, spaces, `.` and `-`). `q` is matched in the order given under "How the functions answer" below; a `q` that only matches outlet names is answered as a name search, and the page writes it to the address as `name`. Returns the kind of match (`town`, `state`, `area`, `name`, `choose` or `none`), the outlets sorted by area then name (no area last; a name search grouped by town), type and product counts for the filters, the total, and, when a recognised town has none but its state does, the state's outlets with `fallback = true`. Only published outlets in active towns are ever matched, by any branch | FR-20–23 |
| `outlet_places(q)` | anyone | With no `q`: towns and states with at least one published outlet, with counts, for the state list and browse chips. With `q` (2+ characters): those towns and states filtered by the same normalisation and other names as `search_outlets`, plus up to 3 matching areas with their counts and up to 3 published shop names that match, for suggestions | AC-20.4, AC-20.8, AC-20.10, AC-22.6 |
| `save_outlet(id, fields, product_ids, confirm_not_duplicate, expected_version)` | admin | Creates when no outlet has this `id` (the client chooses it, so a repeated create returns the same draft), otherwise updates. Checks formats (§3.1). If another outlet in the same town has the same name and neither has a branch label, refuses unless `confirm_not_duplicate` is true, and records the confirmation in the event only when such a duplicate exists (PR #24). On a published outlet, also refuses anything `outlet_problems` lists. Records each changed field, old and new, in one event. `distributor_id` may be set or cleared on any save; a new link to an account that is not `approved` is refused ("Only approved distributors can be linked"), and linking and unlinking are recorded as `linked` / `unlinked` events. When a link is newly set and the name is empty, fills the distributor's business name only | FR-25 |
| `publish_outlet(id, expected_version)` | admin | Draft or hidden → published; sets `ever_published`. Refuses with the list from §4.1. Does not re-run the duplicate rule (it was settled on save) | FR-26 |
| `hide_outlet(id, expected_version, reason)` | admin | Published → hidden; reason required, from the list in DESIGN §3.2 or "Other" with text. The function refuses any other reason; Other is stored as "Other: <text>" so the history shows which was chosen (PR #24) | FR-26 |
| `delete_draft_outlet(id, expected_version)` | admin | Only if `ever_published` is false. Deletes the outlet and its products; writes a `deleted` event holding every last value. Its history stays | AC-26.5, AC-27.3 |
| `save_outlet_town(id, state, name, aliases, active, expected_version)` | admin | Name unique in its state. Until a shop in the town has been published (a row in `outlet_town_live`, added by a trigger on outlets and never removed), the slug follows the name and the state can be corrected; after that the slug and state are fixed. Refuses to deactivate a town with published outlets. Decided 4 Dec 2026 (§10), PR #24 | FR-28 |
| `save_outlet_type(id, name, sort_order, retired, expected_version)` | admin | Add, rename, reorder, retire. A type is never deleted. Retiring is refused while a published outlet uses the type ("8 published outlets use Supermarket. Change their type or hide them first."), as for towns, so a live shop never has a retired type. A retired type is not offered for new outlets and cannot be published (§4.1) | FR-28 |
| `move_outlet_type(id, expected_version, other_id, other_version)` | admin | Swaps the order of two types in one transaction (Move up / Move down). If either version is stale, neither moves and the answer is `stale`. Added in PR #24. | FR-28 |
| `close_distributor(…, hide_linked_outlets, shown_outlet_ids)` (Phase 1, extended) | admin | As today, with two new arguments, `hide_linked_outlets boolean default false` and `shown_outlet_ids uuid[] default null`. Postgres would add a second function rather than change the first, so the migration **drops** `public.close_distributor(uuid, int, text, text)`, creates the six-argument version, and repeats Phase 1's grants (execute for `authenticated` only, revoked from `public`, `anon` and `service_role`); `check:auth`'s recorded grants are updated to the new signature. Exactly one `close_distributor` then exists, and the live admin app's four-argument call still works through the defaults. Between the database push and the admin release (§8 steps 4 and 5) no outlet can be linked yet, because links are made only in the new Outlets screens, so the default cannot leave a linked shop up unasked. The rules, after locking the distributor: (1) `shown_outlet_ids` null (the old four-argument call): no comparison is made and nothing is hidden; with `hide_linked_outlets` true and a null list the call is refused. (2) A list is sent (the new dialog sends one for both choices, empty if it listed none): it is compared, as a set, with the ids of the published outlets linked to the account at that moment; if they differ, nothing is closed and the current list is returned so the admin can choose again. (3) They match: with true, those outlets are hidden in the same transaction, each with the reason "Distributor account closed" and an event; with false, they stay up. The links themselves stay. Reopening changes nothing on the outlets. The admin close dialog lists the linked published outlets and asks (**Decision**, 4 Dec 2026) | §5.5 |
| `admin_outlets_linked_to(distributor_id)` | admin | `{ published, hidden_on_close }`: the published outlets linked to an account, for the close dialog, and those hidden by its closing, for the reopen dialog (**Decision**, 4 Dec 2026) | §5.5 |

Changes to `outlet_towns` and `outlet_types` are recorded by the existing `private.record_history` trigger in `settings_history`, as Phase 1 does for catalogue and settings.

**How the functions answer** (as built in migration `20261204000100_where_to_buy.sql`):

- Success: `{ result: 'done', id, version }`. A new outlet, town or type starts at version 1.
- Stale screen: `{ result: 'stale', id, status, version, by, at }`, where `by` and `at` are the last change.
- Field problems: error `invalid_fields` with a detail such as `{"phone": "invalid"}` or `{"distributor_id": "not_approved"}`.
- Duplicate name: error `duplicate` with `{ other_id, other_name }`. The rule is checked only when an outlet is created or its name, town or branch label changes, so confirming once is enough until one of those changes.
- `publish_blocked` with `{ problems: [...] }`; `wrong_status` (hide a draft, delete a published or hidden outlet); `in_use` with `{ published: n }` (deactivate a town or retire a type that live shops use).
- `close_distributor` checks the account's version and status before the list, so a repeated or stale close answers `stale`; only then does a changed list answer `{ result: 'outlets_changed', outlets: [...] }`.
- Search text is matched literally: `%` and `_` typed by a shopper are not wildcards. Full stops are ignored and hyphens count as spaces, so "P.H." finds PH.
- Search tries, in order: an exact town or other name, an exact state, an exact neighbourhood (area), then the start of a town, other name, state or neighbourhood that has shops (the same rule as the suggestions, so "Port Har" finds Port Harcourt, unless a published shop name also contains the text, when it asks which; Decision, 5 December 2026), then shop names. When places match, up to 3 shops whose name contains the text are listed with them in `choose`; when only shops match, the answer is a name search listing every matching shop, as before.
- `fields` in `save_outlet` is the whole form: a key left out is saved as empty. `product_ids` must always be sent (an empty list means no products); a missing list is refused.
- A create with the id of a deleted draft is refused as `not_found`, so a late repeat cannot bring it back.
- Town and type stale answers carry `by` and `at` from `settings_history`. `admin_outlet_list` carries `state_slug` and `town_slug` for "View on website".
- **Step 2 gate (met in PR #24):** the shared client (`packages/shared/lib/call.ts`) maps `duplicate`, `publish_blocked`, `in_use`, `wrong_status`, `not_found` (as `Answered`, with their details) and the `outlets_changed` answer, so staff see the DESIGN words, never "We couldn't reach Charis".
- `search_outlets` answers with `kind`: `town` (`place`: state, town and slugs), `state`, `area` (`place`: `area`, `area_slug`, `towns`), `name`, `none`, or `choose`. `choose` comes when the typed name is a town in more than one state (`place.same_name` true: "Which Surulere?"), or when the start of what was typed matches more than one town, state or neighbourhood with shops (`same_name` false: "Did you mean…?"), or when a place matches the start of the text and a published shop name contains it (Decision, 5 December 2026). `place.options` lists them, each with `kind`, names, slugs and `count`; after the places come up to 3 shops (`kind` `name`, `name`, and `count`: the shops the name search for that name would show), only when at least one place is listed. Shop names longer than the 60-character name search are left out, here and from the shop suggestions of `outlet_places`, so every shop offered can be opened.
- `outlet_places` answers `{ towns, states, areas, shops }`: `areas` (with `q` only) are up to 3 neighbourhoods with shops whose name starts with the text.

Staff screens also read `admin_outlet_towns` and `admin_outlet_types` (both `security_invoker`, `where is_admin()`), which add each town's and type's outlet counts.

## 6. Admin screens

| Route | Screen (canvas) |
|---|---|
| `/outlets` | List with status tabs and counts, search, state, town and type filters, "Missing: …" on drafts (publish blockers only), the hide reason under hidden outlets, "Linked account closed" where it applies, last changed (date and person), the branch label, or the address when there is none, under the name, "View on website" (AdminOutlets, AdminPhone) |
| `/outlets/new`, `/outlets/:id` | Form with a live preview of the public card. Draft: Save draft, Save and publish, Delete draft (never-published only, with a confirm). Published: Save changes, Hide from website with a reason. Hidden: Save changes, Publish on website. History tab (AdminForm, AdminHistory). Buttons are disabled while a call is in flight (ARCHITECTURE §4.4) |
| `/outlets/towns`, `/outlets/types` | Towns with other names; outlet types (AdminTowns) |
| `/distributors/:id` (Phase 1) | The Close dialog gains, when the account has linked published outlets: "Shops on Where To Buy linked to this account: …" and a choice, "Hide these shops" or "Leave them on the website" (no default; one must be chosen) |

A stale save is shown as "Changed by … at …, reload", with the typed changes listed so they aren't lost (ARCHITECTURE §7.2's pattern).

## 7. Tests

`tests/README.md` gains the table below, as for Phase 1 (ARCHITECTURE §12). Every Phase 2 acceptance criterion maps to a check:

| AC | Check |
|---|---|
| 20.1, 20.2 | pgTAP search: case, spaces, `.`, `-`, other names; website: type "PH" |
| 20.3 | pgTAP state search grouped by town; website: "Rivers" |
| 20.4 | pgTAP `outlet_places(q)` lists only places with published outlets, and up to 3 shop names; website: suggestions after 2 characters |
| 20.5, 20.6 | website: shared `?state=&town=`, `?name=` and filter addresses open straight away; Back works; pgTAP: a town that has had a shop on the website keeps its slug when renamed, same-named towns in two states stay apart |
| 20.9 | pgTAP: a name shared by two states answers `choose` with both; the start of several places answers `choose` with each, followed by up to 3 shops whose name contains the text (`kind` `name`), and text matching one shop and no place answers `name` (Decision, 5 December 2026, migration `20261205000300`); website: "Which Surulere?" and "Did you mean…?" chips |
| 20.10 | pgTAP: a neighbourhood (exact, start, `?area=`) finds its shops and is suggested; website: "3 shops in Trans Amadi" |
| 20.7 | website: keyboard only (arrows, Enter, Escape), combobox roles |
| 20.8 | pgTAP name search returns only published outlets in active towns, 60 and 61 characters; website: "Kitchen World" suggestion and result |
| 21.1 | pgTAP: drafts, hidden, inactive towns and admin-only columns never returned |
| 21.2 | website: heading counts for town, state and name results; pgTAP: 200 outlets returned in full, 201 cut to 200 with the true total |
| 21.3 | pgTAP and website: area then name, no area last |
| 21.4 | website: type and product chips narrow in place; "No shops match these filters" with Clear filters |
| 21.5, 21.6 | website: email as a `mailto:` link and website as "Facebook" (or "Website", "Instagram") opening in a new tab; missing phone, WhatsApp, email and website left out; `tel:+234…` link shown as `0806 917 5834` |
| 21.7 | website: directions link opens a new tab, name with "&" encoded |
| 21.8 | website at 375px: `scrollWidth <= clientWidth` on the page, every link and button 44px or taller, chips wrap |
| 22.1–22.3 | website: town fallback; nothing in town or state; not found |
| 22.4 | website: placeholder cards while loading (slowed response) |
| 22.5 | website: database stopped shows the error state, rest of page works; cache test: errors carry no cache header |
| 22.6 | website: browse chips with counts |
| 23.1 | pgTAP: any product can be ticked; a switched-off product's name, filter chip and count are not returned, `product=<its id>` finds no shop, and all return when it is switched on |
| 23.2, 23.3 | website: "Usually stocks" label; no line when nothing is ticked |
| 24.1–24.5 | admin: filters, search, status counts, branch or address under the name, Missing shows blockers only, hide reason under hidden, "Linked account closed" shown for a closed linked account (also on a hidden shop) and not after reopening or unlinking, View on website, phone layout |
| 25.1–25.5 | admin: field errors kept beside fields, draft saved incomplete, duplicate refused then confirmed, preview, history entry with old and new values; pgTAP boundaries: description 120 accepted and 121 refused, phone and WhatsApp formats, email format, `web_url` with `http://` or `javascript:` refused |
| 25.6, 25.8 | pgTAP: stale save refused; own true repeat returns "saved"; own stale save with different content is stale; same create `id` twice gives one draft; admin: double press on Save draft |
| 25.7 | pgTAP: a linked distributor gains no access to outlet tables; linking copies the business name only; linking a pending, declined or closed account refused, linking an approved one allowed, unlinking always allowed |
| 26.1, 26.4 | pgTAP: each §4.1 problem refused on publish and on saving a published outlet; "Km 4+200" accepted |
| 26.2 | admin: hide reasons, Other needs text; pgTAP: hide of a draft or hidden outlet refused, reason required |
| 26.6 | pgTAP: hidden → published runs the §4.1 checks; publish of an already-published outlet changes nothing; admin: Publish on website on a hidden outlet |
| 26.3 | website: publish then view, and hide then view, each in a fresh browser context |
| 26.5 | pgTAP: delete refused for published or hidden; a draft's delete keeps history; admin: Delete draft with confirm |
| 27.1–27.3 | pgTAP: every event type written; update and delete refused as `anon`, `authenticated` (admin and distributor) and as `postgres` without the setting; allowed only as `postgres` with `charis.personal_data_removal` on; admin: History tab |
| 27.4 | pgTAP: town and type changes land in `settings_history` |
| 28.1–28.3 | pgTAP and admin: add, rename (slug kept once a shop has been on the website; slug and state corrected before that), other names, deactivate refused while in use, unused towns not suggested |
| 28.4, 28.5 | data migration: starting types; pgTAP: retire refused while a published outlet uses the type, retired type not offered or publishable |
| §5.5 closing | pgTAP: exactly one `close_distributor` exists, with Phase 1's grants; the four-argument named call on an account with a linked published shop closes it and hides nothing; true with a null list refused; true with the matching list hides them; false with the matching list leaves them; true or false with a stale list (a shop published or unlinked since) closes nothing and returns the current list; admin: the close dialog's choice |

Also:
- **Concurrency** (added to ARCHITECTURE §12's list): deactivate a town against publishing into it and against moving an outlet into it (the town change waits, then is refused); retire a type against publishing with it (same); two saves on one outlet (the second is stale); close a distributor against linking an outlet to it (the link waits, then is refused).
- **Cache:** on the local stack, a GET to each public function returns `Cache-Control: public, max-age=300`, and an error response does not.
- **Data migration:** loads 11 drafts in Port Harcourt; exactly 9 pass the publish rules and the 2 map-code addresses are refused.

### 7.1 Where the website tests run

The website is a separate repo with no tests of its own. Its journeys live in this repo under `tests/e2e/website/`, as two Playwright projects (`website-desktop` and `website-phone`) that serve a production build of `charis-website` from a checkout of `charis-website` whose path is set in `WEBSITE_DIR` (without it the website projects are left out) against the local stack. Build the website first (`npm ci` then `npm run build` in that checkout, with `REACT_APP_SUPABASE_URL` and `REACT_APP_SUPABASE_ANON_KEY` set to the local stack), because the projects serve its `build/` folder. Run them with `npm run test:website` (one worker, because the tests change shared data). In CI, a `website` job (desktop and 375px) checks out `charis-foods/charis-website` with the read-only credential the owner chooses (§8.1; the workflow is written for a deploy key), builds it against the CI stack and runs them. Until the website change is released (§8 step 7), the job tests the `where-to-buy` branch (`WEBSITE_REF` in `.github/workflows/tests.yml`); at release it is switched to `main` in the same change.

Setting up the key is a one-time owner step. Deploy keys are currently disabled for the `charis-foods` organisation, so `gh repo deploy-key add` fails until the owner enables them there, or chooses another read-only credential (owner decision, open):

```sh
ssh-keygen -t ed25519 -N "" -C "charis-platform CI read-only" -f website_ci_key
gh repo deploy-key add website_ci_key.pub --repo charis-foods/charis-website --title "charis-platform CI (read-only)"
gh secret set WEBSITE_DEPLOY_KEY --repo charis-foods/charis-platform < website_ci_key
rm website_ci_key website_ci_key.pub
```

## 8. Build and release order

| Step | What |
|---|---|
| 1 | Migration, grants, functions and pgTAP tests (local); prove the cache header (§7) |
| 2 | Admin Outlets screens and their Playwright tests (local) |
| 3 | Website `/where` against the local stack: `npm start` in `charis-website` with `.env.local` pointing at `127.0.0.1:54321`; website Playwright tests (§7.1) |
| 4 | After Phase 1's production project exists (ARCHITECTURE §11.1): `supabase db push` |
| 5 | Release the admin app through Phase 1's release flow, so the Outlets screens are live. Before this, the owner accepts or changes each built difference in DESIGN §6.1 (S2-1 onwards) |
| 6 | Admins check the 11 imported shops in production, tick products and publish the nine that pass. Until step 7 the website still shows the old hard-coded list, so "View on website" does not yet show the change; check with the gate instead. **Gate:** `outlet_places` in production returns Port Harcourt with 9 outlets |
| 7 | Before this, the owner has chosen the CI credential (§8.1) and, with a deploy key or token, both Website jobs have run and passed on `where-to-buy` (shown as passed, not skipped); if the owner chose a recorded local run instead, `npm run test:website` has passed headless and is recorded with the platform and website commits it ran on. Then merge the website PR (keeping its branch), then switch `WEBSITE_REF` in `.github/workflows/tests.yml` to `main`; release the website change with the two build variables; check `/where` at 375 px and desktop against production. Read the real response header once (`curl -i` on `rpc/outlet_places`: `Cache-Control: public, max-age=300`; a bad argument: no such header), and hide then re-publish one outlet to see each change within 5 minutes |
| 8 | Extend the uptime check (§8.2) and run `check:auth` |

Phase 2 needs the production database, so it cannot go live before Phase 1's launch. It can be built at any time before then.

**Rollback.** A bad migration is fixed forward with a new migration, as in Phase 1. A bad website release is undone by redeploying the previous website build from the host; the old hard-coded list is still in that build and in git.

### 8.1 Website configuration

| Variable | Source | Local | Production | If missing |
|---|---|---|---|---|
| `REACT_APP_SUPABASE_URL` | website host's settings | `http://127.0.0.1:54321` in `.env.local` (git-ignored) | the production project's `https://` URL | the build stops |
| `REACT_APP_SUPABASE_ANON_KEY` | website host's settings | local publishable key in `.env.local` | production publishable key | the build stops |
| `WEBSITE_DEPLOY_KEY` (CI only) | GitHub secret in `charis-platform` holding a **read-only** credential for `charis-foods/charis-website` only. The workflow is written for a deploy key (`ssh-key:`), but deploy keys are disabled for the organisation, so which credential to use is an **open owner decision** (§7.1): enable deploy keys, go back to a read-only fine-grained token (the checkout then uses `token:`), or accept a recorded local run | not needed (`WEBSITE_DIR`, then `npm run test:website`) | not used | the "Website key" job prints a warning "Website tests did not run" and the Website check shows as **skipped** in the checks list, so other work is not blocked; "All tests" passing does not mean the website was tested. The website PR is not merged until the gate in §8 step 7 is met |

Create React App puts a missing variable into the page as `undefined` without complaint, so a small `prebuild` script in `charis-website` stops the build unless both are set and, outside localhost, the URL starts with `https://`. `.env.example` lists the names only.

### 8.2 Noticing problems

An empty Where To Buy page looks like a normal "no shops" state, so the uptime check (ARCHITECTURE §11.1, "When something breaks") gains one keyword check: `outlet_places` in production must return at least one place. It emails the uptime owner and cover. Phase 1's failure table gains a row: "Where To Buy empty or failing | website shows no shops or the error state | uptime keyword check | check the last outlet changes and grants; republish or fix forward". After a database restore, admins re-check published and hidden outlets, since changes after the backup are lost.

## 9. Additions to the main architecture

When Phase 2 is built, these go into `docs/ARCHITECTURE.md` (and the files named) in the same pull request.

| Section | Addition | Applied |
|---|---|---|
| Intro | A line saying Phase 2 adds the website's Where To Buy page, reading the same database (this file) | step 1 |
| §2 System context | The diagram below; "How the sites connect" notes the website's Where To Buy page | step 1 (the "How the sites connect" line); step 3 (the diagram; applied in `docs/ARCHITECTURE.md` v18) |
| §3 Repository layout | `docs/phase-2/`; `apps/admin/src/outlets/`; `tests/e2e/website/` | step 1 |
| §4.2 Staff admin | The routes in §6 | step 2 (applied) |
| §5.1 Closing | `close_distributor` gains `hide_linked_outlets`; the close dialog asks (§5, §6) | step 1 |
| §5.3 Access rules | One row for the five outlet tables (§4); `anon` may also execute `search_outlets` and `outlet_places`; `outlet_events` append-only | step 1 |
| §6.1 Tables | The tables in §3, and `outlet_towns` and `outlet_types` in the `settings_history` trigger list | step 1 |
| §7 Functions | The functions in §5 | step 1 |
| §7 Removing personal data | Also check `outlets` (contact fields of a shop the person runs) and `outlet_events.changes` | step 1 |
| §7.2 Concurrency and repeats | The lock order in §5 | step 1 |
| §8 Backups | The post-restore re-check of outlets (§8.2) | step 1 |
| §11.1 Launch | Step 3 uptime check gains the keyword check (§8.2); step 7's anonymous-call check also allows the two outlet search functions; the failure table gains the Where To Buy row and the abuse stop (§4); the config table gains §8.1, including the CI credential (open owner decision) | step 1 (grants, smoke check, failure row, concurrency); step 3 (uptime keyword, website job and token) (applied in `docs/ARCHITECTURE.md` v18 with the owner's approval of 5 December 2026) |
| §11.1 `check:auth` | Its recorded grants gain the two `anon` functions and the admin functions; its recorded settings include `anon`'s statement timeout | step 1 |
| §12 Testing | The grant matrix and "every table in §6.1 appears in §5.3" check cover the outlet tables; the concurrency list gains §7's cases; `tests/README.md` gains the Phase 2 AC map; a `website` job checks out `charis-website` (§7.1) | step 1 (grant matrix, §6.1/§5.3 check, concurrency, AC map); step 2 (admin journeys); step 3 (browser job and website journeys) (applied in `docs/ARCHITECTURE.md` v18 with the owner's approval of 5 December 2026) |
| §13 Build order | Stage 8, Phase 2 (§8 here) | step 1 |
| §14 Decisions | The table in §10 | step 1 |
| `CLAUDE.md` | "Read first" points to `docs/phase-2/` | step 1 |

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
| **4 Dec 2026, D4 (as revised by the owner the same day):** when a distributor's account is closed, staff choose whether its linked shops are hidden or left on the website; nothing happens on its own, and reopening changes nothing | §5, §6 |
| **4 Dec 2026:** staff can link a shop to a distributor at any time, only if the account is approved, and remove the link at any time | §3, §5 |
| **4 Dec 2026:** staff can publish a shop at any time, even when its linked account has been closed | §4.1 |
| **4 Dec 2026:** a switched-off product is not shown on shops while it is off; the tick is kept | §3, §4 |
| **4 Dec 2026:** a shop's email and website show on its public card | §4; DESIGN §2.5 |
| **4 Dec 2026:** search also matches neighbourhoods | §5 |
| **4 Dec 2026:** the reopen dialog lists shops hidden by the close, with Publish on website | §5; DESIGN §3.4a |
| **4 Dec 2026:** a town name in two states asks "Which Surulere?" | §5; DESIGN §2.6 |
| **4 Dec 2026** (owner's reply: "decide for number 2"; read as delegated to the lead, who chose option b; the owner confirmed b): a town's slug and state can be corrected until a shop there has been on the website, then both are fixed | §3, §5; PRD AC-28.1 |
| **5 Dec 2026** (owner's answer: "do all this and merge"): shops whose name contains the typed text are listed after the places in "Did you mean…?", so Search finds a shop whose name starts like a place | §5, §7 row 20.9; DESIGN states table |
