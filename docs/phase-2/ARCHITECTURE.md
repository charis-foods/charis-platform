# Where To Buy (Phase 2) — Architecture

**Status:** Draft v1, 4 December 2026. Designed, not built.
**Read with:** `docs/ARCHITECTURE.md` (the platform this builds on; every rule there still applies), `docs/phase-2/PRD.md` (what), `docs/phase-2/DESIGN.md` (screens), `docs/phase-2/mockups/` (the agreed screens, a snapshot of the canvas).

Everything about Phase 2 lives in `docs/phase-2/`. `docs/ARCHITECTURE.md` describes Phase 1 and is not changed by this phase. Section 9 lists what Phase 2 adds to its sections, so whoever builds Phase 2 can apply those changes there in the same pull request (CLAUDE.md: "update it in the same change").

The public website's **Where To Buy** page (`foodsfromcharis.com/where`) stops listing 11 shops typed into its code. Instead it searches the shops ("outlets") that admins publish in the staff admin. Publishing, editing or hiding a shop shows on the website within 5 minutes, with no code change or redeploy.

## 1. How the parts connect

```mermaid
flowchart LR
  SHOPPER(["Shopper<br/>phone / desktop"]) --> WHERE["foodsfromcharis.com/where<br/>charis-website (CRA)"]
  STAFF(["Charis admin"]) --> ACCESS["Cloudflare Access"] --> OUT["Staff admin · Outlets<br/>/outlets · /outlets/towns · /outlets/types"]

  subgraph SB["Supabase (same project as the portal)"]
    PUB["search_outlets()<br/>outlet_places()<br/>security definer · anon may execute"]
    ADM["save_outlet · publish_outlet · hide_outlet<br/>delete_draft_outlet · save_outlet_town · save_outlet_type<br/>is_admin() · expected_version"]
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
  A->>DB: save_outlet(id, fields, expected_version)
  DB->>DB: lock row · is_admin() · version check · write outlet + outlet_events
  A->>DB: publish_outlet(id, expected_version)
  DB->>DB: check §4 rules · status = published · event
  S->>W: types "PH"
  W->>DB: GET rpc/outlet_places (suggestions)
  W->>DB: GET rpc/search_outlets?town_slug=port-harcourt
  DB-->>W: published outlets, public fields, sorted by area then name
  W-->>S: cards: call · get directions · usually stocks
```

## 2. What changes where

| Part | Change |
|---|---|
| `charis-website` | `/where` keeps its route, header and hero. The hard-coded `Distributor` cards are replaced by a search box, place chips, filters and cards read from the two public functions with plain `fetch` (no new library). Two build variables: `REACT_APP_SUPABASE_URL` and `REACT_APP_SUPABASE_ANON_KEY` (the publishable key, public by design). The old list is removed in the same release |
| `apps/admin` | New `src/outlets/` with the routes in §6 and an **Outlets** group in the side nav |
| `supabase/migrations` | One migration for the tables, grants, views and functions below, with its pgTAP tests. A second, data-only migration loads today's 11 shops as drafts |
| `apps/portal` | No change |
| `packages/shared` | No change. The website shares no code with the platform (ARCHITECTURE §2); it copies the card styles from DESIGN.md |

## 3. Data

| Table | Columns |
|---|---|
| `outlet_towns` | `id`, `state` (must be a state in `locations`), `name`, `slug` (unique per state), `aliases text[]` (e.g. `PH`, `PHC`), `active`, `version`, timestamps |
| `outlet_types` | `id`, `name` (unique), `sort_order`, `retired`, `version` |
| `outlets` | `id`, `name`, `branch_label`, `type_id`, `description` (≤ 120), `town_id`, `area`, `address`, `phone_e164`, `whatsapp_e164`, `email`, `web_url`, `status` (`draft` / `published` / `hidden`), `hidden_reason`, `distributor_id` (nullable, `on delete set null`), `internal_note`, `published_at`, `version`, timestamps |
| `outlet_products` | `outlet_id`, `product_id` (Phase 1 `products`), primary key on both |
| `outlet_events` | append-only: `outlet_id`, `type`, `actor_id`, `at`, `changes jsonb` (field: old, new), `reason` |

- **Why towns are not `locations`.** Shoppers search by town, and a town does not match one LGA: shops people call "Port Harcourt" sit in both Port Harcourt and Obio/Akpor LGAs. `outlet_towns` is the list shoppers search; its state is checked against `locations` so spellings stay the same as the portal's.
- **No map positions (Decision).** Directions open a map search for the shop's name and written address, so `publish_outlet` refuses map codes such as `RXF5+FVR`.
- **Phones** are stored as `+234…` and checked by the functions; the website shows them as `0806 917 5834`.
- A linked distributor's portal profile is never copied or exposed. The link exists so admins can see which shops are Charis distributors.

```mermaid
erDiagram
  OUTLET_TOWNS ||--o{ OUTLETS : "located in"
  OUTLET_TYPES ||--o{ OUTLETS : "kind of"
  OUTLETS ||--o{ OUTLET_PRODUCTS : "usually stocks"
  PRODUCTS ||--o{ OUTLET_PRODUCTS : "listed as"
  OUTLETS ||--o{ OUTLET_EVENTS : "history"
  DISTRIBUTORS |o--o{ OUTLETS : "may be linked"
```

## 4. Access

- **Signed out (the website) reads nothing directly.** `anon` gets no table or view grant for any outlet table; it may only execute `search_outlets` and `outlet_places`. These are `security definer`, read only, and return only: name, branch label, type, description, area, address, town, state, phone, WhatsApp, email, web address and product names, for outlets that are **published**, in an **active** town, with a name, type, town and address. Drafts, hidden outlets, `internal_note`, `hidden_reason`, `distributor_id`, versions and events never leave the database.
- Both public functions set `Cache-Control: public, max-age=300` through PostgREST's `response.headers`, which is the "within 5 minutes" in PRD §5.6. They limit `q` to 60 characters and return at most 200 outlets.
- **Admins** (the one staff role, ARCHITECTURE §5.2) read the tables through `admin_outlet_list` (`security_invoker`, `where is_admin()`) and change them only through the functions in §5. There is no outlet-specific role (**Decision**: every staff account can manage the list).
- Distributors get nothing from these tables.
- The ARCHITECTURE §5.3 grants list gains the two `anon` functions and the admin functions, and the pgTAP grant check covers them. The ARCHITECTURE §11.1 smoke check's "except reading `locations`" becomes "except reading `locations` and calling the two outlet search functions".

## 5. Functions

Same rules as ARCHITECTURE §7: one transaction, lock first, check the caller after the locks, check `expected_version`, write `outlet_events`, return only what the caller may read.

| Function | Caller | Does | PRD (phase 2) |
|---|---|---|---|
| `search_outlets(q, state, town_slug, type_id, product_id)` | anyone | Normalises `q` (case, spaces, `.` and `-`), matches town names, aliases, states and outlet names. Returns the matched place, the outlets sorted by area then name (no area last), type and product counts for the filters, and, when a town has none but its state does, the state's outlets with `fallback = true` | FR-20–23 |
| `outlet_places()` | anyone | Towns and states with at least one published outlet, with counts, for suggestions, the state list and the browse chips | AC-20.4, AC-22.6 |
| `save_outlet(id, fields, product_ids, expected_version)` | admin | Creates (`id` null, status draft) or updates. Checks phone format, description length and a duplicate name in the same town without a branch label (returns a warning the screen must confirm). Records each changed field, old and new, in one event | FR-25 |
| `publish_outlet(id, expected_version)` | admin | Draft or hidden → published. Refuses, listing what is missing: name, type, town, address, an address that is only a map code, an inactive town | FR-26 |
| `hide_outlet(id, expected_version, reason)` | admin | Published → hidden; reason required | FR-26 |
| `delete_draft_outlet(id, expected_version)` | admin | Only if it was never published; its events go with it | AC-26.5 |
| `save_outlet_town(id, state, name, aliases, active, expected_version)` | admin | Name unique in its state; refuses to deactivate a town with published outlets | FR-28 |
| `save_outlet_type(id, name, sort_order, retired, expected_version)` | admin | Add, rename, reorder, retire; a type in use cannot be deleted | FR-28 |

## 6. Admin screens

| Route | Screen (canvas) |
|---|---|
| `/outlets` | List with status tabs and counts, search, state, town and type filters, "Missing: …" on drafts, last changed, "View on website" (AdminOutlets, AdminPhone) |
| `/outlets/new`, `/outlets/:id` | Form with a live preview of the public card; Save draft, Save and publish, Hide from website with a reason; History tab (AdminForm, AdminHistory) |
| `/outlets/towns`, `/outlets/types` | Towns with other names; outlet types (AdminTowns) |

A stale save is shown as "Changed by … at …, reload", with the typed changes listed so they aren't lost (ARCHITECTURE §7.2's pattern).

## 7. Tests

- **pgTAP:** `anon` and a distributor can call the two public functions and nothing else on these tables; drafts, hidden outlets, inactive towns and every admin-only column never appear in either function's result; every admin function refused without `aal2`; publish refuses each missing item and a map-code address; stale versions refused; aliases, case and punctuation match; the state fallback; sort order; product filter; the 200 limit.
- **Playwright, website** (against the local stack, 375 px and desktop): browse chips, type-ahead with the keyboard, shared result address and Back, type and product filters, town fallback, nothing found, the database stopped (friendly error, rest of page works).
- **Playwright, admin:** add town, add outlet, duplicate warning, publish blocked then passed, appears on the website, hide with reason, history, stale save.
- **Data migration:** loads 11 drafts in Port Harcourt; 9 can be published as they are and the 2 map-code addresses are refused.

## 8. Build and release order

| Step | What |
|---|---|
| 1 | Migration, grants, functions and pgTAP tests (local) |
| 2 | Admin Outlets screens and their Playwright tests (local) |
| 3 | Website `/where` against the local stack: `npm start` in `charis-website` with `.env.local` pointing at `127.0.0.1:54321` |
| 4 | After Phase 1's production project exists (ARCHITECTURE §11.1): `supabase db push`; admins clean up and publish the 11 shops in production, ticking products |
| 5 | Release the website change (on Vercel or Cloudflare, whichever hosts it then) with the two build variables; check `/where` at 375 px and desktop |
| 6 | Add the two functions to the uptime check |

Phase 2 needs the production database, so it cannot go live before Phase 1's launch. It can be built at any time before then.

## 9. Additions to the main architecture

When Phase 2 is built, these go into `docs/ARCHITECTURE.md` in the same pull request.

| Section | Addition |
|---|---|
| Intro | A line saying Phase 2 adds the website's Where To Buy page, reading the same database (this file) |
| §2 System context | The diagram below; "How the sites connect" notes the website's Where To Buy page |
| §3 Repository layout | `docs/phase-2/`; `apps/admin/src/outlets/` |
| §4.2 Staff admin | The routes in §6 |
| §5.3 Access rules | One row for the five outlet tables (§4); `anon` may also execute `search_outlets` and `outlet_places` |
| §7 Functions | The functions in §5 |
| §11.1 Launch, step 7 | The anonymous-call check also allows the two outlet search functions |
| §13 Build order | Stage 8, Phase 2 (§8 here) |
| §14 Decisions | The table in §10 |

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
