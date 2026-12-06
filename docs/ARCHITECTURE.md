# Charis Platform — Architecture

**Status:** Draft v54, 6 December 2026 (v54: Phase 6, the Charis Blog at `foodsfromcharis.com/blog`, added with the owner's approval of 6 December 2026 (D1 to D7): §1.1, §2, §5.3, §7, §8, §11, §12, §13 and §14 point to `docs/phase-6/`; the website Worker gains a small script for `/blog`, the sitemap and RSS; v53: the supermarket's documents, owner, 6 December 2026: `settings.charis_tin`, `update_settings` keeping it when a screen does not send it, and the supermarket receipt made on request by `invoice-pdf`, §5.3 storage note, §6, §7; v52: the distributor terms filled in, version `2026-12-06`, with no "draft" in their wording, so the terms row in §14, the facts Charis must supply and the Terms mockup change (owner, 6 December 2026, "do that yourself" and "dont use draft"); v51: Phase 4's `record_unanswered` is for signed-out callers only; the production smoke check writes nothing; v50: Phase 4's privacy line wording credited to the owner with the team's "clearly"; v49: Phase 4's `admin_unanswered_questions()` deletes old rows when staff open the list. v48: Phase 4's Questions with no answer read through `admin_unanswered_questions()`; v47: the Phase 4 earnings terms join Charis's approval of the terms text before invites; the team's Phase 4 choices noted in §14; v46: the Ask Charis visitor privacy record lives in `docs/phase-4/ARCHITECTURE.md` §9, not in `docs/TERMS.md`; the Phase 4 access row names its views; v45: "active after the first paid order" applies only to distributors who buy and resell (owner, "Only for buy-and-resell"); the portal footer's new links switch on at launch step 9; v44: the owner's answers after the tenth review round in §14; the portal's top strip keeps today's links; launch step 9 has the adviser confirm the Ask Charis privacy line; v43: the website's phone menu shows below 1025px once it has seven items (owner, 6 December 2026, "Phone menu below 1025px"); v42: the owner's answers after the eighth review round in §14; Ask Charis visitors in the privacy notice (`docs/TERMS.md`, adviser to confirm); v41: the For distributors exception to Ask Charis's Become a distributor marked as the team's (to avoid a self-link); `docs/DESIGN.md` §4's menu is pointed at Phase 4; v40: the portal header keeps its own signed-out buttons; Phase 4 adds no fixed cost; v39: the owner's later Phase 4 answers in §14 (approval step, Ask Charis's Become a distributor, the 90-day wording); the portal's own sign-in switch at launch; the smoke check writes one marked text; v38: launch step 9 includes Phase 4's release checks and the footer sign-in switch, the portal footer too; a weekly look at the unanswered list; v37: "Distributor sign in" released in the website footer at launch, next to "Become a distributor" (owner, 6 December 2026, "Footer only"); the portal's header and footer follow the website's; the admin home shows when the unanswered list is full; v36: the website's header menu gains Distributors and Supermarkets with no sign-in link (owner, 6 December 2026), so §2 and launch steps 9 and 10 change; Phase 4 uptime check, personal-data step, tables and tests; v35: Phase 4 after the five-reviewer review, with the owner's answers of 6 December 2026: §2, §5.3 grants, §7 recovery, §11.1 smoke check, check:auth and failure table, §13 stage 10 and §14; v34: Phase 4, the For distributors and For supermarkets pages and Ask Charis, added with the owner's approval of 6 December 2026, §2, §5.3, §7 and §14; v33: the supermarket money fixes, owner, 6 December 2026: §5.3 rows for `admin_sm_restore_candidates` and `admin_sm_outlet_choices`, and `my_payout_lines` reads the reason saved on each payout line; v32: the website's top menu returned to what it was before, so "Become a distributor" is in its footer only and "Distributor sign in" is released in the footer only at launch, owner, 6 December 2026: "menu returned to what it was before", §2, §11.1 steps 9 and 10; v31: the portal review fixes, owner, 6 December 2026: the "branch linked" and "money due" distributor emails (the money-due email states the net, due less adjustments still owed back, and is sent when that net rises or falls while above ₦0) and the contact details in "contact Charis now", §9, the sign-up guidance for a link opened elsewhere, §5.1, and `my_voided_payouts.settled_kobo`, §5.3; v30: supermarket invoice copies out of date when the money received changes, and a lost supermarket invoice PDF re-made by staff, owner, 6 December 2026, §5.5, §8; v29: a "Payment submitted" alert clears itself when its order leaves Payment under review, and a new one is raised when the order returns to review with a receipt, owner, 6 December 2026, §6; v28: the website's "Page not found" page, a "Where to buy" link on each product page, and "Become a distributor" in its navigation and footer, owner, 6 December 2026, §2, with launch step 9 releasing only "Distributor sign in", §11.1; v27: the owner's decisions of 6 December 2026 on payout records: Void, then choose; Settled outside the site, with undo; §5.3 rows for `sm_adjustment_settlements`, `my_voided_payouts` and the new `my_settlements`, §14; v26: doc corrections, owner, 6 December 2026: `recheck_notification_job` in the server key's grants (§5.3) and the retry rule (§9), the launch backup gate after production exists (§11.1), and the payout phone fields in the data-removal steps (§7); v25: Where To Buy shows no shop contact details, owner, 6 December 2026, §14; v24: the owner's answer of 6 December 2026 on review round 2 of PR #39, the Void tick, §14; v23: the owner's answers of 6 December 2026 on the review of PR #39, §14; v22: the §5.3 access rows for `sm_adjustment_settlements` and `my_voided_payouts`, owner, 6 December 2026; v21: the owner's Phase 3 follow-up decisions (payout email method, a typed payout account kept through a password reset, void with a reason, no correction without a share, no forfeit email, Settled by hand), owner, 5 December 2026, §14; v20: the Contact page's top row is Phone and Email only, and its one form has a three-way switch (General, Supermarket, Distributor), owner, 5 December 2026, §2 and §14; v19: the public website moved into this repo as `apps/website`, and the old `charis-website` repo archived, owner, 5 December 2026, §11.4, with the owner's approval of 5 December; v18: Phase 3, supermarket orders and distributor earnings, and the Where To Buy website tests, added with the owner's approval of 5 December; v17: Phase 2, Where To Buy, added with the owner's approval of 4 December; v8 to v16: the project owner's decisions of 30 November, §14; v5 to v16: fixes from architecture reviews; v2: admin split into its own app; v3: Cloudflare for DNS and hosting; v4: build and test everything locally first, and cut features the first release doesn't need — see §1.1)
**Repo:** `charis-foods/charis-platform`
**Read with:** `docs/PRD.md` (what), `docs/DESIGN.md` (how it looks), `CLAUDE.md` (rules for building), `docs/mockups/` (agreed screens)

The Charis platform is three web apps on one database:

| App | Address | Who uses it | Mockups |
|---|---|---|---|
| **Distributor portal** (`apps/portal`) | `distributors.foodsfromcharis.com` | Distributors and applicants | `docs/mockups/distributor/` |
| **Staff admin** (`apps/admin`) | `admin.foodsfromcharis.com` | Charis staff (admins) | `docs/mockups/admin/` |
| **Public website** (`apps/website`) | `foodsfromcharis.com` | Everyone | the live site itself (§11.4) |

All three are built from this repo. The portal and the admin share the Charis styles through `packages/shared`; the website keeps its own CSS. All three read the one Supabase database and deploy together from the `release` branch (§11.1).

**Phase 2 (Where To Buy)** adds the public website's Where To Buy page, which searches the shops staff publish, and an **Outlets** section in the staff admin. Both read the same database. Its full design is `docs/phase-2/ARCHITECTURE.md`; this document records what it changes here. Its database (stage 8, step 1), the admin Outlets screens (step 2) and the website page with its browser tests (step 3, now in `apps/website`) are built; the website page is released only after the production database exists (`docs/phase-2/ARCHITECTURE.md` §8 step 7).

**Phase 3 (supermarket orders and distributor earnings)** adds a **Supermarkets** section to the staff admin, where staff enter supermarket orders, deliveries, payments and distributor payouts, and **My supermarkets** and **Payouts** to the portal, where a linked distributor sees their shares and payouts and keeps a payout bank account. Supermarkets have no login. Its full design is `docs/phase-3/ARCHITECTURE.md`; this document records what it changes here. It is built (stage 9) and goes live after Phase 1 and Phase 2 are in production.

**Phase 5 (business records)** adds a private ledger to the staff admin: admins record every naira that leaves the business and every naira that comes in other than sales (expenses, salaries, loans, machinery, owner money, other income), and the database works out monthly profit, cash and year reports, reading sales and payouts from the Phase 1 and Phase 3 tables. Distributors see none of it. Its full design is `docs/phase-5/ARCHITECTURE.md`; this document records what it changes here.

**Phase 6 (the Charis Blog)** adds a blog to the public website at `foodsfromcharis.com/blog`, with posts, author pages, topic filters, share cards, a sitemap and RSS, and a **Blog** section in the staff admin where staff write, preview, publish, edit and take down posts and keep a short author profile. The website's Worker gains a small script that writes each post's share tags (owner, 6 December 2026, D2). Its full design is `docs/phase-6/ARCHITECTURE.md`; this document records what it changes here.

This document describes how the platform is put together: the parts, where each business rule is enforced, the database, and how it is deployed. Where it adds to the PRD it is marked **Decision** (§14). Facts only Charis can supply are settings, never hard-coded.

---

## 1. Principles

1. **The browser is untrusted.** It renders screens and calls functions. It never calculates a payable total, never changes an order's status by writing to a table, and never sees the service-role key.
2. **The database is the backend.** Business rules live in Postgres: row-level security (RLS) for who can read what, and `SECURITY DEFINER` functions for every state change. There is no separate API server.
3. **One transaction per business event.** Each state change writes the record, the audit event and any notification job together, or nothing at all.
4. **History is append-only.** Payment submissions, reviews, confirmations, delivery dates and settings changes add rows. A correction adds a row and marks the old one superseded or void; it never rewrites or deletes it.
5. **Snapshots, not references, on invoices.** An issued invoice copies prices, buyer details, seller details and bank instructions. A new account means a new version, never a changed one (§5.5).
6. **Email is best-effort; the dashboard is the source of truth.** Emails come from a saved job list, so a failed email never loses or reverses an event.
7. **Local first.** Everything is built and tested on one computer (all three apps, the database, sign-in, storage and email capture) before anything is deployed. Cloudflare and the production database are launch steps (§11).
8. **Build what the PRD needs, no more.** Each part below exists because an acceptance criterion needs it. Anything else waits until real use shows it's needed (§1.1).

### 1.1 Deliberately left out of the first release

The items below were considered and cut or simplified. Each can be added later without reworking what's built.

| Left out | What we do instead | Add it when |
|---|---|---|
| A background job runner with automatic email retries | Saving an email job triggers the sending function straight away (a Supabase database webhook). Failed, stuck and uncertain emails are listed in the admin site with a Resend button (§9), which covers NOT-02/03 | Failed emails become common |
| A separate discrepancy system | One status, *Payment needs attention*, with a reason category (no payment found, wrong receipt, short payment, other) and a message to the distributor. It already blocks scheduling (AC-07.4). Staff can reopen the review (§6.2) | Charis wants the app to allocate money itself |
| Live-updating admin queues | Queues refresh when the page is focused and every 60 seconds | Staff ask for it |
| Idempotency keys on every action | Keys for `place_order` and `submit_payment`. Other order actions send the version shown, so a repeat or a stale screen is refused (§7.2). Phase 5 business records are the exception: every write takes a request key (`docs/phase-5/ARCHITECTURE.md` §6.0) | — |
| A cloud staging database | The local Supabase stack is the test environment. One cloud project (production) at launch | Real users exist and changes need a rehearsal |
| Preview deploys | GitHub Actions (`.github/workflows/tests.yml`) runs every test suite on a fresh local Supabase stack for each pull request and each push to `main`; it deploys nothing | After the first deploy |
| Automated screenshot comparison and a bundle-check script | Charis reviews screens against the mockups (DES-10). A one-line lint rule stops the apps importing each other | — |
| Nightly clean-up of unused receipt uploads | They stay in the private bucket | Storage use grows |
| Working-days calendar | Calendar days (§14) | Charis asks for it |
| VAT, discounts, invoice expiry, stock reservation | Not in this release (§14) | Charis decides |
| Split staff roles and an invite feature | One admin role; the lead developer adds people (§5.4) | The team grows |
| A secret key for the bank account lock | Only the database owner can change it (§5.5) | — |
| Reports page | Queue counts and the DASH-06 totals on the admin home page; Phase 5 adds the business-records reports (`docs/phase-5/`) | Charis asks for more figures |
| Server rendering or a build-time page per post for the website | The website stays a single-page app. Only `/blog`, `/blog/*` and `/sitemap.xml` run a small Worker script that writes the page's title and share tags into the built page, and the sitemap and RSS (Phase 6, owner, 6 December 2026, D2; `docs/phase-6/ARCHITECTURE.md` §7) | Search or sharing needs more than tags |

What stays, because the PRD depends on it: database-enforced permissions, every state change in one checked and audited transaction, invoice snapshots, reported vs confirmed payment kept apart, the delivery clock starting at confirmation, the separate admin site, the admin second factor, and permission checks on every receipt and invoice download.

---

## 2. System context

```mermaid
flowchart LR
  subgraph Platform["charis-platform repo"]
    WEB["Public website<br/>foodsfromcharis.com<br/>apps/website (Vite + TS)"]
    WHERE["/where · Where To Buy (Phase 2)"]
    PORTAL["Distributor portal<br/>distributors.foodsfromcharis.com<br/>React + Vite + TS static app"]
    ADMIN["Staff admin<br/>admin.foodsfromcharis.com<br/>React + Vite + TS static app<br/>+ Outlets (Phase 2) · Supermarkets (Phase 3)"]
  end

  ACCESS["Cloudflare Access<br/>staff identity gate"]

  subgraph SB["Supabase (one project per environment)"]
    AUTH["Auth<br/>email+password · Google"]
    DB["Postgres<br/>tables · RLS · RPC functions"]
    ST["Storage<br/>receipts, invoices and business records (private) · product images and blog pictures (public)"]
    EF["Edge Functions<br/>send-notifications · invoice-pdf · get-receipt · get-record-file (Phase 5)"]
    HOOK["Database webhook<br/>on new email job or invoice"]
  end

  RESEND["Resend<br/>transactional email + Auth SMTP"]
  GOOGLE["Google OAuth"]

  SHOPPER(["Shopper"]) --> WHERE
  DIST(["Distributor<br/>phone / desktop"]) --> PORTAL
  STAFF(["Charis staff"]) --> ACCESS --> ADMIN
  WEB -- "Become a distributor / Sign in links" --> PORTAL
  WHERE -- "search_outlets · outlet_places<br/>publishable key, no sign-in" --> DB
  PORTAL -- "supabase-js (anon key + distributor JWT)" --> AUTH & DB & ST
  ADMIN -- "supabase-js (anon key + staff JWT)" --> AUTH & DB & ST
  AUTH <--> GOOGLE
  HOOK --> EF
  PORTAL & ADMIN -- "receipts and invoices, with user session" --> EF
  EF -- "service role (server only)" --> DB
  EF --> RESEND
  AUTH -- "verification / reset email" --> RESEND
  STAFF -. "checks bank account manually" .-> BANK[("Charis bank")]
```

**How the sites connect.**
- The **public website** lives in this repo as `apps/website` (ported from `charis-foods/charis-website` on 5 December 2026, §11.4) and keeps its pages and look, apart from Where To Buy (Phase 2), a "Page not found" page for unknown addresses, a "Where to buy" link on each product page, and "Become a distributor" to `https://distributors.foodsfromcharis.com/register` in its footer (owner, 6 December 2026). Its header menu is Home, Our Products, About Us, Where To Buy, Distributors, Supermarkets and Get In Touch, with no sign-in link (Phase 4; owner, 6 December 2026: "it should be distributor and supermarkets there thats it"); "Distributor sign in" to `https://distributors.foodsfromcharis.com/sign-in` and "Become a distributor" are buttons on the For distributors page, and "Distributor sign in" is added to the footer next to "Become a distributor" in launch step 9 (owner, 6 December 2026: "Footer only"). It never links to the admin site. Its real pages are `/`, `/about`, `/where`, `/contact`, `/distributors`, `/supermarkets` (Phase 4), `/product/{syrup,grain,meal,oats,date}` and (Phase 6) `/blog`, `/blog/{slug}` and `/blog/author/{slug}`, with `/sitemap.xml` and `/blog/rss.xml`; the portal links only to these and to the social addresses the site itself uses. The footer's Blog link goes to `/blog` (on the portal, `https://foodsfromcharis.com/blog`) behind a blog switch turned on once the first posts and the Worker are live (`docs/phase-6/ARCHITECTURE.md` §10). The Contact page shows only Phone and Email at the top (its Location item and, later, its "Become a distributor" item were removed). Below them is one form with a three-way switch: "General" loads the contact form, "Supermarket" loads the stockist enquiry for shops and supermarkets, both sending through Web3Forms, and "Distributor" loads no form but is a link to the portal's register page (owner, 5 December 2026: "we should not have two forms on the contact us.. it should be one form for general and supermarkets.. maybe you can switch it. on the same form so it has different forms when you switch it.." and "this can be better we have a button under become a distributor it is not aligned with the others.. bad design..we need a better way.. maybe we take it off from here and leave phone and email and in the contact form where we hve general  supermarket, distributor.. each load a different form.. distributor does not load it just takes you to the distributot page").
- The **portal** reproduces the website's header and footer (DESIGN.md §4) and links back to public pages.
- **Phase 2:** the website's Where To Buy page (`/where`) calls two public database functions, `search_outlets` and `outlet_places`, with the publishable key and no sign-in (`docs/phase-2/ARCHITECTURE.md` §1, §4).
- **Phase 4:** the For supermarkets page reads nothing from the database, and For distributors reads the answers for its Questions section. Ask Charis, a free question box on every website page (no AI service), calls `website_answers()` and `record_unanswered(q)` with the publishable key, and reuses `search_outlets` for shops in a place; staff manage the answers in the admin's Website answers section (`docs/phase-4/ARCHITECTURE.md`).
- **Phase 6:** the blog pages call `blog_posts`, `blog_post` and `blog_author` with the publishable key, and the website's Worker calls `blog_post`, `blog_author` and `blog_post_slugs` for share tags, the sitemap and RSS; staff write in the admin's Blog section and upload pictures to the public `blog-images` bucket (`docs/phase-6/ARCHITECTURE.md`).
- **Phase 3:** staff admin › Supermarkets (orders, accounts and branches, Who owes us, distributor payouts); portal › My supermarkets and Payouts, shown only to a distributor linked to a branch (`docs/phase-3/ARCHITECTURE.md` §1, §9).
- The **admin site** is not linked from anywhere public. Staff bookmark it. Emails to staff (for example "Payment submitted") link to `https://admin.foodsfromcharis.com/orders/:id`; emails to distributors link to the portal.
- The portal and admin share code through `packages/shared` and share one Supabase project per environment. The public website (`apps/website`) shares no code with them, only brand assets and the database's public functions (Phase 2's two search functions, Phase 4's `website_answers` and `record_unanswered`, and Phase 6's four blog functions). The Phase 6 marks reader is written twice, once in the website and once in the admin, both tested against one fixture (owner, 6 December 2026, D1).

**Why admin is a separate app (Decision).** The data is protected by the database whichever site a request comes from (§5), so the split is not what keeps distributors out of staff actions. It adds:
- **Separate sign-in sessions.** Browsers keep storage per site, so a staff session never mixes with a distributor session.
- **A second lock on the site.** The admin site sits behind Cloudflare Access. It does not protect the database or sign-in service; those have their own checks (§5.4).
- **No staff code in distributor browsers.** The portal bundle contains no admin screens at all.
- **Clear separation** for staff and distributors, matching the mockups.

**DNS and hosting (Decision): Cloudflare.** The DNS for `foodsfromcharis.com` moves from Squarespace to Cloudflare (the domain stays registered with Squarespace; only the nameservers change). All three apps are hosted on Cloudflare, and each app's address is attached as a Custom Domain in Cloudflare, which creates the DNS record automatically. Moving DNS to Cloudflare is what makes Cloudflare Access possible on `admin.foodsfromcharis.com`, because Access only protects addresses that go through Cloudflare. See §11.3 for the DNS move. The public website also moves from Vercel to Cloudflare (§11.4) in the same launch window as the portal (owner, 5 December 2026). Access needs the DNS move, not the website move. Vercel's free plan doesn't allow business use, so this also removes the need for a paid Vercel plan.

---

## 3. Repository layout

One repo, npm workspaces, three apps (the portal, the staff admin and the public website) and one shared package:

```
charis-platform/
├── CLAUDE.md
├── docs/
│   ├── PRD.md · DESIGN.md · ARCHITECTURE.md
│   ├── mockups/                      # design snapshot, not app code
│   ├── phase-2/                      # Where To Buy: PRD, DESIGN, ARCHITECTURE, mockups
│   └── phase-3/                      # supermarket orders and distributor earnings
├── packages/
│   └── shared/                       # used by both apps; never imports from apps/
│       ├── styles/
│       │   ├── tokens.css            # CSS variables from DESIGN.md §7
│       │   ├── base.css              # Nunito on body, focus rings, resets
│       │   └── components.css        # Button, PillButton, Card, Field, badges
│       ├── assets/                   # CharisLogo.svg, product photos, favicons
│       ├── components/               # Button, PillButton, Card, Field, StatusBadge,
│       │                             # CopyField, Timeline, ReceiptViewer, InvoiceView
│       └── lib/
│           ├── supabase.ts           # createClient(url, anonKey) factory
│           ├── money.ts              # kobo ↔ NGN, Intl.NumberFormat('en-NG')
│           ├── dates.ts              # Africa/Lagos formatting
│           ├── status.ts             # status → label, badge style
│           ├── rpc.ts                # typed wrappers for every database function
│           └── database.types.ts     # generated: supabase gen types typescript
├── apps/
│   ├── portal/                       # → distributors.foodsfromcharis.com
│   │   ├── index.html · vite.config.ts · wrangler.jsonc
│   │   └── src/
│   │       ├── main.tsx
│   │       ├── layout/               # public-style Header (DESIGN.md §4), Footer
│   │       ├── auth/                 # sign-in, register, Google, complete profile, reset
│   │       ├── catalogue/ · cart/ · orders/ · payments/ · profile/
│   │       ├── supermarkets/         # Phase 3: My supermarkets, Payouts, payout account
│   │       └── routes.tsx
│   ├── admin/                        # → admin.foodsfromcharis.com
│   │   ├── index.html · vite.config.ts · wrangler.jsonc
│   │   └── src/
│   │       ├── main.tsx
│   │       ├── layout/               # staff strip + brown bar + side nav, grey surface
│   │       ├── auth/                 # staff sign-in, "not staff" screen
│   │       ├── queues/               # dashboard queue counts and lists
│   │       ├── applications/         # approve, decline
│   │       ├── orders/               # search, order detail, timeline
│   │       ├── payments/             # review, confirm, flag as needing attention
│   │       ├── delivery/             # schedule, reschedule, complete
│   │       ├── notifications/        # dashboard alerts, failed emails, resend
│   │       ├── settings/             # products, prices, zones, bank, lead time, admins
│   │       ├── outlets/              # Phase 2: Where To Buy outlets, towns, types
│   │       ├── supermarkets/         # Phase 3: orders, accounts, Who owes us, payouts
│   │       ├── records/              # Phase 5: business records (expenses, salaries, loans, months, reports)
│   │       └── routes.tsx
│   └── website/                      # → foodsfromcharis.com (public website, no sign-in)
│       ├── index.html · vite.config.ts
│       └── src/                      # pages, product pages, contact form, WhereTo/ (Phase 2)
├── supabase/                         # ONE database for all the apps
│   ├── config.toml
│   ├── migrations/                   # all schema, RLS, functions, storage policies
│   ├── seed.sql                      # test products, test staff — local/test only
│   ├── functions/                    # Deno: send-notifications, invoice-pdf, get-receipt, get-record-file (Phase 5); exact imports, deno.lock
│   └── tests/                        # pgTAP tests for RLS and RPCs
├── tests/e2e/
│   ├── portal/                       # distributor journeys, 375px and desktop
│   ├── admin/                        # staff journeys, desktop and phone
│   ├── website/                      # the public website's pages and Where To Buy journeys
│   └── journey.spec.ts               # end-to-end: portal + admin together (PRD §13)
├── scripts/check-auth.mjs            # §11.1
├── brand/                            # moved into packages/shared/assets when scaffolding
├── .env.local.example                # names only; .env.local (git-ignored) holds every local value
├── .env.production.example           # names only; the values live in Cloudflare and Supabase
└── package.json                      # workspaces: apps/*, packages/*
```

Rules:
- `packages/shared` holds only things both apps need. Portal-only and admin-only screens stay in their app.
- No app imports from another, and the website's source (`apps/website/src`) imports nothing from `packages/shared` (its build config reuses the shared env check), enforced by an ESLint `no-restricted-imports` rule, so the portal build contains no admin code.
- Both apps call the database only through `packages/shared/lib/rpc.ts` and typed reads, so a schema change shows up as a type error in whichever app is affected.

---

## 4. Frontend

### 4.1 Distributor portal (`apps/portal`)

Look: white header with the Charis logo, "Distributor portal" badge and Cart button; cream and white pages; roomy cards; one clear next step per screen (mockups README).

| Route | Guard | Screen (mockup) |
|---|---|---|
| `/sign-in`, `/register`, `/reset-password` | Signed-out | SignIn, Register, AccountStates |
| `/terms` | Everyone | Terms and privacy notice (Terms) |
| `/update-password` | Recovery session only | SignIn (reset state) |
| `/complete-profile` | Verified email, signed in, no distributor profile, not an admin | CompleteProfile, GoogleComplete |
| `/` | Distributor | Dashboard; PendingApproval if pending; declined screen with the reason and Charis's contact details, and nothing else, if declined |
| `/products` | Pending (no prices) or approved | Products |
| `/cart` | Pending (no amounts) or approved | Cart / MobileCheckout |
| `/orders`, `/orders/:id` | Approved, own orders | Orders, OrderDetail |
| `/orders/:id/invoice` | Approved, own orders | Invoice |
| `/orders/:id/pay` | Approved, own orders, any version's PDF has been ready | SubmitPayment |
| `/profile` | Pending or approved | Profile; Phase 3: the Payout account card (approved) |
| `/supermarkets`, `/supermarkets/payouts` | Phase 3: approved (shown in the navigation only when linked to a branch) | My supermarkets, Payouts (`docs/phase-3/ARCHITECTURE.md` §9) |

A closed account cannot sign in. Signed-out screens, apart from `/terms`, give no phone or email; "Contact Charis" links to `https://foodsfromcharis.com/contact`. An admin account that signs in to the portal is told to use a separate distributor account and is signed out. These screens are for clarity; the database enforces both (§5).

Sign-in returns to the page that was asked for, only if it is a path inside the same app. The "check your email" screen always adds "If you already have an account, sign in or use Forgot password."

**Payment wording is the same on the dashboard, order list, order page, invoice and pay page:**

Terms used throughout: an order is **closed** when it is cancelled. **Balance** = received − refunded − current invoice total: below zero the customer owes Charis, above zero Charis owes the customer. **A cancelled order owes nothing (Decision, 3 December 2026):** only money Charis still holds counts, and Charis owes it back; otherwise it is level. An order is **payable** when it is awaiting payment, or needs attention with `no_payment_found` or `short_payment`. The **amount to pay** is what the customer owes. The invoice and pay pages show the **full** wording and, where the column says so, the account. The dashboard, order list and order page never show an account; where the account is shown they say the **short** text and link to the invoice. The first row that fits applies. On a confirmed, ready or delivered order with a balance, add "You still owe ₦X. Contact Charis." or "Charis owes you ₦X.":

| Order | Account details | Wording |
|---|---|---|
| Closed as refunded | hidden | "Cancelled and refunded. Do not pay.", the amount refunded and Charis's message. With a receipt since, also "Receipt received."; otherwise "I have already paid" |
| Closed, no receipt since closing | hidden | "Cancelled. Do not pay." with Charis's message and, if any PDF was ever ready, "I have already paid" |
| Closed, receipt received since | hidden | "Cancelled. Do not pay. Charis is checking your receipt." |
| Delivered | hidden | "Delivered on {date}" |
| Ready, delivery date passed | hidden | "Payment confirmed. Your delivery date, {date}, has passed. Contact Charis." |
| Ready | hidden | "Payment confirmed. Delivery date: {date}" |
| Confirmed | hidden | "Payment confirmed. Delivery is at least {n} days after Charis confirms payment, from {earliest date}. Charis will set your date." |
| Under review | hidden | "Receipt received, under review. Charis is checking its bank account. Do not pay again. Paid twice? Contact Charis." |
| Needs attention, `wrong_receipt` | hidden | "Charis needs another receipt. Do not pay again." with "Send corrected receipt" |
| Needs attention, `other` | hidden | "Charis needs to speak to you about this payment. Do not pay again." with "Send another receipt" |
| Payable, current PDF not ready | hidden | "Preparing your invoice", with "Retry"; "I have already paid" if an earlier version was ready |
| Payable, account not allowed | hidden | "Charis is updating its bank details. Do not pay until you receive a new invoice."; "I have already paid" |
| Needs attention, `short_payment` | shown | Full: "Received ₦X. Pending ₦Y. Pay only ₦Y to this exact account by bank transfer outside this site, then tell us." with "I have paid". Only ₦Y has a copy button. Short: "Received ₦X. Pending ₦Y." with "View invoice and pay" |
| Needs attention, `no_payment_found` | shown | Full: "We can't find your payment. If you have paid, do not pay again: send another receipt. If you have not paid, pay ₦Y to this exact account by bank transfer outside this site, then tell us." with "Send another receipt". Short: "We can't find your payment." with "View invoice" |
| Awaiting payment | shown | Full: "Pay this exact account by bank transfer outside this site, then tell us." with "I have paid" and "One transfer for each invoice is easiest. If one transfer covers several invoices, say so in the note. Ordered by mistake? Contact Charis before paying." Short: "Awaiting payment." with "View invoice and pay" |

In needs attention Charis's message is **always** shown as well. Every screen shows the PDF button only when §4.6 allows the download; otherwise "Invoice not available to download". The text above, "Retry" included, is exact, and it wins over a mockup that differs.

**Sign-in.** A wrong password, an unknown email and a closed account all show one message: "We couldn't sign you in. Check your email and password, or contact Charis." Supabase's own error for a closed account is never shown. Someone calling the sign-in service directly could still see it.

**Checkout blocked.** `quote_cart` returns a code for each reason; the cart and checkout show this text beside the button, and never an internal reason:

| Code | Distributor sees |
|---|---|
| not approved | "Charis is reviewing your application. You can order once it is approved." |
| no zone, disabled zone or unknown charge | "We can't deliver to your area yet. Contact Charis." |
| restricted product | "{product} can't be delivered to your area. Remove it to continue." |
| product unavailable, or quantity rule | the product and the rule, beside the line |
| price, availability, charge or address changed since the total was shown | "Something changed since you last saw this total. Check the details below, then place the order again." |
| bank account not ready, or seller details missing | "Ordering is paused for a short time. Please try again later or contact Charis." |

### 4.2 Staff admin (`apps/admin`)

Look: yellow "CHARIS STAFF AREA" strip, brown bar with white links and a "Staff admin" badge, grey work surface with white panels, denser tables and filters. Same Nunito type and Charis colours (DESIGN.md, PRD DES-09). Desktop first, but the queues and payment review must work on a phone, as cards rather than a wide table. Every route except sign-in needs an admin (§5.2).

| Route | Screen (mockup) | PRD |
|---|---|---|
| `/sign-in`, `/reset-password`, `/update-password` (recovery session only), `/second-factor` | admin sign-in by email, password and code; no Google | §3 |
| `/` | Queues with counts: applications, payments awaiting review, needs attention, invoices needing a new version (with "Tell distributors they can pay", §5.5), invoice PDFs not ready, awaiting scheduling, upcoming, overdue, completed. Totals this month: placed, cancelled, confirmed, refunded. Unsent emails. A warning when the bank account is not ready (AdminQueues) | §8, DASH-01/02/06, AC-04.8 |
| `/applications` | Approve / decline (AdminApprovals), with a warning naming any other account with the same phone, business name or address, and whether it is closed or declined | Decision |
| `/orders` | Search by dealer reference, invoice or order number, business name or reported payer; filter by distributor, state, status, date | AC-06.1, DASH-02 |
| `/orders/:id` | Detail, every invoice version, full timeline, internal notes, emails sent (a record, no Resend); "Cancel order", "Record more money", "Record a refund" (and close), "Go ahead without the balance", "Reopen", "Issue revised invoice" | DASH-03/04 |
| `/orders/:id/review` | Invoice, amount due, receipts and earlier submissions side by side; record the payment (§7.4), or flag it (no payment found, wrong receipt, other); correct or void (AdminReview) | FR-06, FR-07 |
| `/orders/:id/reconcile` | Accept a payment that has no bank reference | AC-06.2 |
| `/orders/:id/schedule` | Confirmation time, earliest date; set or change delivery date (AdminSchedule), with staff notes | FR-08 |
| `/orders/:id/complete` | Actual delivery date; "Undo delivery record" (AdminComplete) | FR-09 |
| `/distributors`, `/distributors/:id` | Profile, orders, emails sent; close or reopen the account, listing its open orders | §8 |
| `/notifications` | Dashboard alerts; unsent emails with Resend; all emails sent, searchable by recipient | NOT-03/04 |
| `/outlets`, `/outlets/new`, `/outlets/:id`, `/outlets/towns`, `/outlets/types` | Phase 2 Where To Buy: outlet list, add and edit with preview and history, towns, outlet types (`docs/phase-2/ARCHITECTURE.md` §6) | FR-24–28 |
| `/supermarkets/orders`, `/supermarkets/orders/new`, `/supermarkets/orders/:id`, `/supermarkets/accounts`, `/supermarkets/accounts/new`, `/supermarkets/accounts/:id`, `/supermarkets/owed`, `/supermarkets/payouts`, `/supermarkets/payouts/:distributorId` | Phase 3: supermarket orders, accounts and branches, Who owes us, distributor payouts; `/settings` gains the supermarket price and `/distributors/:id` a Supermarkets tab (`docs/phase-3/ARCHITECTURE.md` §9) | FR-29–38 |
| `/records`, `/records/entries`, `/records/entries/new`, `/records/entries/:id`, `/records/entries/:id/edit`, `/records/salaries`, `/records/loans`, `/records/loans/new`, `/records/loans/:id`, `/records/reports`, `/records/months`, `/records/sales`, `/records/payouts`, `/records/settings` | Phase 5 Business records: monthly report, entries, salaries, loans, reports, months, categories and payees; files open through `get-record-file` (`docs/phase-5/ARCHITECTURE.md` §9, `docs/phase-5/DESIGN.md` §2) | FR-50 to FR-56 |
| `/settings/*` | Products, prices, units, minimums, zones, locations, bank account, lead time, notification recipients, admins (list and Remove access), product description and image, delivery restrictions, change history | §10 |

Screen behaviour that matters for correctness:
- **Recording a payment** (§7.4) needs one or more bank credits (reference, date, amount) and the "I checked the bank" tick (AC-06.2/06.3). **All start empty and unticked and are never filled from the receipt or invoice.** If the amount is not the invoice total, the screen asks the one question in §7.4. If a reference is already on another invoice, or an unreferenced credit has the same date and amount, the screen shows it and needs a tick and a reason. The queue says "Reported amount matches invoice". The order list can be filtered by who owes money: customer, Charis, nobody (`admin_order_list.owes`, by the Balance rule in §4.1).
- **Accept and schedule** may appear as one form, but it calls two functions, so two events are recorded (PRD §7).
- **Empty, loading, success and disabled** states use these words everywhere: "Nothing here yet." (empty), "Loading…", "Saved." or the new status (success), and a disabled button says beside it what is missing (DES-07).
- **Actions with lasting effect** (cancel, close as refunded, reopen, undo delivery, void, correct a payment while the order needs attention, create a new invoice, go ahead without the balance, record a refund, close an account, remove an admin, flag, schedule, deliver; Phase 3, approved by the owner on 5 December 2026: record a supermarket payment that is not exactly the balance (an exact payment is guarded by the empty fields and the bank tick, as in Phase 1), issue a changed invoice, issue an updated copy, cancel, mark delivered, undo a delivery, record or void a return, correct or remove a payment, refund, apply credit, void a refund or a credit move, write off or undo a write-off, record, correct or void a payout, trust a new phone, restore shares, change a delivery charge or a branch's distributor, remove a branch, close or reopen a supermarket account, set or correct a delivery date) first show a confirmation that repeats the names and figures and says what the distributor will be emailed.
- **Queues** show the age of their oldest item and highlight anything waiting more than 24 hours since it entered the queue (overdue: since the delivery date; upcoming and completed have no age).
- **Internal and customer text** are separate labelled fields (AC-06.10). In every function `internal_note` and `reason` are admin-only; `customer_message`, `customer_note` and `reason_category` are shown to the distributor.
- A repeat or stale call is shown as information ("Already confirmed by … at …"), not as a failure.

### 4.3 Data access pattern (both apps)

- **Reads:** `supabase.from('<view or table>').select(...)`, under the rules in §5.3. Admin screens read `admin_queue_counts`, `admin_order_list`, `admin_unsent_jobs` and `admin_money_totals`, so counts always reflect real states (DASH-01). Totals are for the current Lagos month, shown separately (DASH-06): **placed** = current invoice totals of orders issued in the month that are not closed; **cancelled** = totals of those that are closed; **refunded** = refunds recorded in the month; **confirmed** = amounts of active credits recorded in the month.
- **Writes:** only `supabase.rpc('<function>', {...})`. The only direct table writes allowed from the browser are the distributor's own cart rows.
- **Request state:** TanStack Query. No other state library. Query keys include the user id, and the cache is cleared on sign-out or user change.
- **Admin refresh:** queues refetch when the page is focused and every 60 seconds. No live connection (§1.1).
- **Types:** `database.types.ts` is generated from the schema after every migration.

### 4.4 Idempotency from the client

**Place order** and **Submit payment** create new records, so each attempt has a UUID **idempotency key**. Before the first call the app saves the key **and the exact request** (the quote hash; or the submission fields and uploaded paths) in `localStorage`, per user and checkout, or per user and order. On reload it only **asks** what happened, with `my_attempt(kind, order_id, key)`, which changes nothing. If the attempt succeeded, the result is shown. If not, the screen shows the saved details and waits for a new press; a page load never places an order or reports a payment. It is removed only after a definite success or a refusal that created nothing, and on sign-out. A double-click, a dropped connection, or a refresh and resubmit therefore reuses the same key, and the database returns the original result (AC-03.8, AC-05.7). The database rules in §7.2 still hold if the browser loses the key.

Every other action on an order sends the order `version` the screen was showing (§7.2). A repeat or stale call is refused with the current state ("Already confirmed by … at …"), which the app shows as information, not as a failure (AC-06.7, AC-09.7). Buttons are also disabled while a request is in flight.

### 4.5 Receipt upload flow (portal, phone-first)

1. Distributor picks 1–3 files (PDF/JPG/PNG, ≤10 MB each). The file input accepts only those types. Another type, such as an iPhone HEIC photo, shows "{file} couldn't be added. Use PDF, JPG or PNG. On an iPhone, take a screenshot of the receipt and choose that." The bucket enforces type and size. This is tried on a real iPhone before launch (DES-10).
2. Files upload to `{distributor_id}/{attempt_key}/{file_uuid}` in the private `receipts` bucket, without upsert. The app remembers finished files for the attempt, so a retry uploads only the missing ones, under new file ids.
3. Only after all uploads succeed, the app calls `submit_payment` (§7) with the paths. Amount: whole kobo, above zero, at most ten times the invoice total. Payment date: not after today in Lagos and at most 90 days before the order date (an order may replace a cancelled or lost one already paid). Payer: required, up to 120 characters. Reference up to 60, note up to 500. The database checks all of these, and the screen shows each error beside its field.
4. The function requires 1–3 **distinct** paths, each an existing object above zero bytes with an allowed type and size, in the caller's own folder for this attempt key, and not attached to another submission. It then records the submission and moves the order as §6.2 says.

If step 2 fails, nothing is submitted (AC-05.3). Uploads that are never submitted stay in the private bucket in release 1 (§1.1). Browsers cannot overwrite or delete receipts. Receipts are viewed as described in §8.

### 4.6 Invoices and the stored PDF

**Decision:** a distributor pays only from an issued invoice that they can download, and Charis keeps the same file.

- `place_order` issues invoice version 1 from the checkout snapshot. Admins issue later versions by hand: when the bank account changes (§5.5), or when recording a payment that is less or more than the invoice, if they choose a new invoice (§7.4). Items, quantities and prices are the same on every version. Each version snapshots its bank details, issue date, any adjustment with its reason, its total, and the amount received at issue. **A new version replaces the old one:** the distributor sees and downloads only the new one; Charis keeps the old one, marked replaced.
- Each version has one PDF in the private `invoices` bucket, made by the `invoice-pdf` Edge Function from the saved snapshot with `pdf-lib`, `@pdf-lib/fontkit` and an embedded Nunito font (exact versions pinned). Before stage 3 is built, a sample must show the ₦ sign, logo and Nunito correctly on iPhone, Android and desktop.
- The PDF shows everything in PRD FR-04 (no tax or discount lines), the transfer narration, version, issue date, any "Agreed adjustment" with the reason, the **Invoice total**, what had been received, and **Amount due**. With nothing due it says "Paid" and shows no account; otherwise it shows the account and "Unpaid" or "Part paid". It always says "Check the portal before paying. This invoice may have been replaced."
- **Made once.** The function takes an invoice id, renders, and uploads without overwrite. If the file is already there (a lost reply, or two calls at once) it uses that file. It always downloads the stored file and hashes **those** bytes, then calls `finish_invoice_pdf(id, sha256)`, which marks it ready, and, in the same transaction, queues the "invoice ready" email. The same webhook mechanism as email (§9) starts it; the distributor and admins can also press Retry (`can_make_invoice_pdf`, §5.2). `admin_queue_counts` shows any not ready after 5 minutes.
- **Until the current version is ready, account details are hidden.** A distributor can report a payment once **any** version has been ready, because they may have paid from it (AC-04.9). The order itself is safe.
- **Who can download (Decision):** admins, any version. The distributor, only the current version, when it is ready, the order is not closed, and either the payment is confirmed or the account on it is allowed (AC-04.3). Otherwise they wait for the revised invoice. Copies already downloaded cannot be recalled, which is why the PDF says to check the portal.
- **On screen,** `InvoiceView` shows the same snapshot without the account details, which come only from `my_payment_instructions`. Its live payment status is "Unpaid", "Receipt received, under review", "Payment needs attention", "Payment confirmed", "Cancelled" or "Cancelled and refunded" (FR-04). A test compares the PDF's text with the snapshot.
- The transfer narration is the dealer reference and invoice number (`CHR-D-00123 CHR-INV-00456`), each with a copy button. Admins still match by hand; a missing invoice number does not stop acceptance.

---

## 5. Identity, roles and access

### 5.1 Sign-up, approval and closing

```mermaid
flowchart TD
  A["Register form<br/>business details and email"] --> V["Email link proves ownership<br/>any earlier password is cleared"]
  G["Continue with Google<br/>(already verified)"] --> C
  V --> C["Complete profile<br/>review details, set password<br/>register_distributor()"]
  C --> D["Dealer reference issued<br/>status = pending"]
  D --> E["Browse products, no prices<br/>checkout blocked"]
  E --> F{"Admin decision"}
  F -- approved --> H["Prices and checkout"]
  F -- declined --> I["Reason and contact details only"]
  I -- "approve later" --> H
  H -- "close account" --> J["Cannot sign in"]
  J -- reopen --> H
```

- **Decision:** Charis approves distributors before they can order. They receive their dealer reference immediately and can browse products **without prices** until approved.
- **Decision: nothing entered before the email is verified is trusted.** Supabase keeps a password chosen at sign-up when the link is clicked, and silently ignores a second sign-up for an unverified address. Anyone could otherwise register somebody else's email with their own password and delivery address. So:
  - The Register form collects business details and email, **no password**. The details stay in that browser (`localStorage`), stored under the email typed and never in sign-up metadata; they are shown only when the verified email is the same, and deleted on success, on sign-out and after 7 days. The app signs up with a random throwaway password.
  - A `before update` trigger on `auth.users` sets the password to null whenever `email_confirmed_at` changes from null to a value.
  - The link opens `/complete-profile`: review the details (or an empty form on another device), set a password, read the terms at `/terms` and tick them (the tick starts empty), and call `register_distributor`. Only then do the profile and dealer reference exist. Google users do the same without a password.
  - Somebody who loses that session uses "Forgot password" and returns to the same screen.
  - **Guidance (owner, 6 December 2026).** "Check your email" says: "Open it in this browser on this device to keep the details you typed. Anywhere else, you fill them in again." When no details were kept, `/complete-profile` says "Fill in your details again. The details you typed stay in the browser where you typed them, so they are not here if you opened the link somewhere else.", and while no password is set: "Finish in this tab. If it closes before you submit, use Forgot password on the sign-in page with {email} to come back here." A used or expired sign-up link also says "Already opened it once? Use Forgot password with the same email to set a password and finish your application." and offers a Forgot password button.
- Registering an existing verified email creates nothing, and registering an unverified one only re-sends the link (AC-01.2). `register_distributor` requires a verified email and an **accepted** terms version, stores it, locks the Auth user row, and returns the existing profile if called again. The terms text and its version live in `packages/shared`; a migration adds the new version to `terms_versions` in the same release. Earlier versions stay accepted until a later migration retires them, so the live app and a rollback keep working.
- **Profile changes.** Email change uses Supabase Auth with secure email change on (links to both addresses). **If the mailbox is lost (Decision): by hand.** Charis phones the number **on file** and confirms the person. Then an admin closes the account, the lead developer changes the email in the Supabase dashboard, and the admin reopens it, with a staff message saying why. Closing and reopening clear every old way in (below). The person uses "Forgot password" with the new address. The reference, orders and invoices are kept. There is no feature for this in the app. Password change asks for the current password, or sets a first one for a Google user from a recent sign-in; Auth itself enforces both (§11.1), so a call that skips the screen is refused. "Connect Google" uses Auth manual linking; same-email Google sign-in links automatically. "Keep me signed in" starts unticked; without it the session is kept in `sessionStorage`.
- The login email in `auth.users` is the authoritative email. A trigger copies it to `distributors`; nobody edits that copy.
- **Allowed changes:** pending → approved, pending → declined, declined → approved, approved → closed, closed → approved. Each requires the version the screen showed. A mistaken approval is undone by closing the account with a message.
- **Declined:** sees the reason and contact details only. No products, prices or cart.
- **Closing (Decision).** `close_distributor` sets the status, bans the Auth user and deletes their sessions in one transaction. Auth refuses a banned user even with an unexpired token, and the database helpers below return nothing for a closed account, so access stops at once. A token issued before the closure stays refused after reopening (§5.2). Nothing is deleted. Open orders stay in the admin queues. If the person had paid but sent no receipt, an admin reopens the account, the receipt is sent, and the account is closed again; otherwise the orders are closed or finished as usual; their emails still go out, without account details. Both closing and reopening clear the login in the same transaction: sessions, second factors, non-email identities (a linked Google account), `auth.flow_state` and `auth.one_time_tokens` rows, pending tokens and the password (a sign-in code already obtained would otherwise work for five minutes, ban or no ban). Reopening then lifts the ban, and the person uses "Forgot password". A reopened account is a normal approved account until it is closed again.
- Phase 2: closing also asks whether the account's linked Where To Buy shops are hidden or left up, and reopening lists the shops hidden by the close (`docs/phase-2/ARCHITECTURE.md` §5).
- Phase 3: closing forfeits the distributor's supermarket shares not yet paid out, after showing what will be forfeited (`shown_forfeit_kobo`); a close made by mistake, or as a step in a procedure such as the lost-mailbox close and reopen above, is followed by **Restore shares** once the account is reopened (`docs/phase-3/ARCHITECTURE.md` §6.3). For a payout, Charis phones the distributor's **trusted number**, set at approval and moved only by staff, not the number on file; changing the payout account or the profile phone needs a fresh sign-in and is emailed (§6.5 there).
- A closed person can register again with another email. Approval is the control: the application shows matches on phone, business name or address.
- **Password recovery has two screens.** `/reset-password` (signed out) asks for the email; the link opens `/update-password`, which needs the recovery session. Both apps have both. Supabase refuses a password change without the second factor once one is enrolled, so an admin recovery session goes to `/second-factor` first. Distributors are not offered a second factor; if one exists, the portal says "Contact Charis", and closing and reopening the account clears it. Links last 1 hour.

### 5.2 Roles

**Decision:** one staff role, **admin**, with no split. It is a stored value, so roles can be split later.

```sql
session_is_live()         -- the token's session_id is a row in auth.sessions for auth.uid()
is_admin()                -- session_is_live(), active row in admins, and the session is aal2
current_distributor_id()  -- session_is_live(), own distributor if pending or approved, else null
approved_distributor_id() -- session_is_live(), own distributor if approved, else null
can_read_receipt(file_id) -- is_admin(), or the file is on an order of approved_distributor_id()
can_read_invoice(id)      -- is_admin(), or the download rule in §4.6
can_make_invoice_pdf(id)  -- is_admin(), or the approved owner, when the version is current, not ready, and the order not closed
can_resend(job)           -- is_admin(), not replaced, failed or unknown or stuck, and private.job_still_true (§9); never null
```

Supabase says access tokens of revoked sessions stay valid until they expire, so every helper, and every function a signed-in person can call, checks `session_is_live()`. Deleting a session therefore stops it at once, and it never works again. Roles and statuses are read from tables on every call, so a change takes effect immediately. A login is either an admin or a distributor, never both (**Decision**); the functions that create either refuse the other.

Four kinds of people act on the system: distributors; admins; the **lead developer**, who owns the database and deployments; and the **project owner**, who makes the decisions in §14. Today the last two are the same person and there is no backup (§14).

### 5.3 Access rules

RLS decides **rows**. It cannot hide or protect **columns**, so admin-only data is never stored on a row a distributor may read.

| Object | Pending | Approved | Admin |
|---|---|---|---|
| `distributors` | read own (through `my_profile`) | same | read all |
| `distributor_reviews`, `distributor_events` | — | — | read |
| `products`, `product_variants` | read active | read active | read all |
| `variant_prices` | — | read current | read all |
| `delivery_zones`, `variant_restrictions` | — (through `quote_cart`) | same | read |
| `locations` | read by everyone, signed out included (the Register form needs it) | same | read |
| `carts`, `cart_items` | read/write own | read/write own | — |
| `orders`, `order_items` | — | read own | read all |
| `payment_submissions`, `submission_files` | — | read own | read all |
| `invoices` | — | — (`my_invoices`, no account details) | read |
| `payment_confirmations`, `payment_credits`, `refunds`, `payment_reviews`, `staff_notes`, `order_events`, `delivery_schedules`, `delivery_completions` | — | — (views below) | read |
| `order_closures`, `terms_versions`, `notification_jobs`, `admin_notifications`, `settings`, `settings_history`, `admins` | — | — | read |
| `admin_*` views | no rows | no rows | read |
| Storage `receipts` | — | insert into own folder; no read, update or delete | no direct access |
| Storage `invoices` | — | — | no direct access |
| Storage `product-images` | public read | public read | write |
| Phase 2: `outlet_types`, `outlet_towns`, `outlets`, `outlet_products`, `outlet_events`, `outlet_town_live` (written only by a trigger) | only through `search_outlets` and `outlet_places` (published shops' public fields) | — | read through RLS and the `admin_outlet_*` views; change only through the outlet functions |
| Phase 3: `sm_accounts`, `sm_branches`, `variant_sm_prices`, `sm_events`, `sm_orders`, `sm_order_lines`, `sm_invoices`, `sm_returns`, `sm_payments`, `sm_refunds`, `sm_credit_moves`, `payout_account_history`, `distributor_payouts`, `payout_lines`, `payout_checks` | — | — (own shares, branches and payouts only through `my_sm_shares`, `my_sm_branches`, `my_payouts`, `my_payout_lines`) | read through the `admin_sm_*` views; change only through the Phase 3 functions |
| Phase 3: `admin_sm_restore_candidates` (the orders a restore after a mistaken close gives back) and `admin_sm_outlet_choices` (shops not already a supermarket branch) | — | — | read (owner, 6 December 2026) |
| Phase 4: `website_answers`, `website_answer_events` (append-only), `unanswered_questions` | answers that are on, only through `website_answers()`; unanswered text written only through `record_unanswered(q)` | — | answers and their history read through RLS and the `admin_website_*` views; `unanswered_questions` has no grant, and is read (and its old rows deleted) only through `admin_unanswered_questions()`; change only through `save_website_answer`, `dismiss_unanswered`, `dismiss_unanswered_older`, `answer_unanswered` |
| Phase 3: `payout_accounts` | — | own row through `my_payout_account`; changed only by `set_payout_account` after a fresh sign-in | read |
| Phase 3: `sm_adjustment_settlements` (`id`, `order_id`, `kind`, `amount_kobo`, `note`, `by`, `at`, `payout_id`, `undone_at`, `undone_by`, `undo_reason`; rows never deleted, only the undo columns can be set, `keep_fixed`) | — | — (the share shows only the amounts, as `settled_kobo` and `settled_outside_kobo` in `my_sm_shares`, and through `my_settlements`; never the staff note) | read (RLS `admin_read`); written only by `settle_sm_order`, `settle_sm_adjustment`, `void_payout_outcome` ("got this money") and `undo_sm_settlement` (owner, 6 December 2026) |
| Phase 3: `my_voided_payouts` (`security_barrier` view: `id`, `paid_on`, `total_kobo`, `method`, `reference`, `bank_name` and `account_last4` for a bank transfer only, `voided_at`, `void_reason`) | — | own payouts voided by `void_payout` or `void_payout_outcome`, with the reason, `part_settled` and `settled_kobo` (how much is still settled outside the site: its share settlements still active, between ₦0 and the payout total, owner, 6 December 2026); the original of a corrected payout is left out (its correction is in `my_payouts`), and so is a payout voided as "got this money" while all of its settlements are active (it is listed once any is undone) | — (staff read voided payouts through `admin_sm_payout_history`, which gives `kept_money` and `kept_part_undone`, active settlements only) (owner, 6 December 2026) |
| Phase 3: `my_settlements` (`security_barrier` view: `id`, `order_id`, `invoice_number`, `branch_name`, `amount_kobo` signed, `settled_at`, `payout_paid_on`) | — | own active settlements outside the site, never the note | — (staff read `sm_adjustment_settlements`) (owner, 6 December 2026) |
| Phase 5: `br_requests`, `br_category_groups`, `br_categories`, `br_payees`, `br_staff`, `br_loans`, `br_entries`, `br_entry_versions`, `br_files`, `br_months`, `br_month_events`, `br_change_history` | — | — | no direct access: read only through the `admin_br_*` functions and change only through the `br_*` functions, each checking `is_admin()` |
| Phase 6: `blog_posts`, `blog_post_events` (append-only), `blog_authors`, `blog_author_events` (append-only), and the `admin_blog_posts` and `admin_blog_post_events` views | live posts and their authors' public fields only through `blog_posts`, `blog_post`, `blog_author` and `blog_post_slugs` | same | read through RLS and the views; change only through `save_blog_post`, `publish_blog_post`, `unpublish_blog_post`, `delete_blog_draft` and `save_blog_author` (own profile) (`docs/phase-6/ARCHITECTURE.md` §5) |
| Storage `blog-images` (Phase 6) | public read | public read | insert only, into `posts/` or their own `authors/{user id}/` folder; no update or delete (`docs/phase-6/ARCHITECTURE.md` §8) |
| Storage `records` (Phase 5 receipts and loan papers) | — | — | insert into own folder (`<user id>/<request key>/<file id>`); no read, update or delete; opened only through `get-record-file` |

- A closed account gets nothing. Declined accounts and people with no profile get nothing except `my_account_status()` (status; for a declined account its reason; Charis's contact details) and, with a verified email and no profile, `register_distributor`.
- The cart policies check, on insert and update, that the cart belongs to `current_distributor_id()` and the variant is active; `qty` is an integer from 1 to 100,000 (a check constraint).
- Browser roles have no insert, update or delete grant on any table except the two cart tables, so audit rows cannot be changed or removed through the API.
- **Customer views** run with their owner's rights, are `security_barrier`, list their columns explicitly and filter by `approved_distributor_id()` in the view (`my_profile` by `current_distributor_id()`): `my_order_events` (only `visibility = 'customer'`; actor shown as "You" or "Charis"), `my_invoices`, `my_payment_confirmations` (time, earliest date), `my_balances` (invoice total, received, refunded, balance), `my_closures` (kind, amount refunded, date, customer message, whether a payment confirmation still stands), `my_deliveries` (dates, customer notes, actual date). None returns `reason` or `internal_note`.
- **Admin views** use `security_invoker = true` and also `where is_admin()` (aggregates `having is_admin()`).
- **Phase 5:** the `br_*` tables have no select, insert, update or delete grant for `anon` or `authenticated`. Admins read only through the `admin_br_*` functions and write only through the `br_*` functions, each checking `is_admin()` (`docs/phase-5/ARCHITECTURE.md` §4, §7).
- `public_settings` exposes only `lead_time_days` and Charis's public contact details, to signed-in distributors.
- **Grants fail closed.** The first migration revokes default privileges on tables, sequences and functions in `public` from `anon`, `authenticated` and `service_role`, and function `execute` from `PUBLIC` for the migration role everywhere. Each migration then grants exactly what is listed: `anon` only `locations` and, for Phase 2, execute on `search_outlets` and `outlet_places`, which return published shops' public fields only, and, for Phase 4, execute on `website_answers`, which returns answers that are on, and `record_unanswered`, the only `anon` write, which can add only bounded unanswered texts (`docs/phase-4/ARCHITECTURE.md` §3.3, §4) (it has no session to check), and, for Phase 6, execute on `blog_posts`, `blog_post`, `blog_author` and `blog_post_slugs`, which return live posts and their authors' public fields only (`docs/phase-6/ARCHITECTURE.md` §5.3); `authenticated` its RPCs, views and helpers; `service_role` only what the Edge Functions need (`claim_notification_job`, `recheck_notification_job`, `finish_notification_job`, `finish_invoice_pdf` and their reads, and Phase 5's `record_file`, executable by it alone). Trigger functions and every owner-only function live in a `private` schema that the API does not expose and `service_role` cannot use. pgTAP compares actual grants with the list, and checks that every table in §6.1 is in the table above.
- RPCs return only fields their caller may read.

### 5.4 Admin sign-in and the lead developer's checklists

**Built in two parts (Decision, 1 December 2026).** Basic sign-in came first: email and password, for a login with an active row in `admins`. The second part, built on 2 December 2026, added the second factor (`aal2`), enrolling and "Waiting for access", `open_admin_enrolment`, `activate_admin`, `remove_admin`, and their notices. Both parts are built and tested locally, before anything is hosted. The local test logins each have a code, set by `npm run db:secrets`.

Both apps use the same Supabase Auth, whose address is public. Cloudflare Access protects the **admin site**, not the data or the sign-in service. The data is protected as follows:

1. **Second factor (Decision):** every admin permission requires a TOTP-verified session (`aal2`), through `is_admin()`. A password alone, or a portal or Google sign-in, gives nothing. **Only the code recorded at activation counts (Decision, 2 December 2026):** `activate_admin` saves the admin's code in `admins.factor_id`, and `is_admin()` accepts a session only when Supabase recorded that code as the one checked for it and the code still exists. Supabase lets a signed-in person remove their own code, and lets a password alone set up a new one once none is left; such a code gives nothing. A lost or removed code means the checklist below again.
2. **Role check** in the same helper.
3. **Supabase Auth settings** recorded in §11.1: minimum 12-character passwords, rate limits, current password required.
4. **Outer gate (Decision): Cloudflare Access** on `admin.foodsfromcharis.com`, with its `workers.dev` and preview addresses off, set up before it is opened. One-time code to listed emails, 24-hour sessions. The lead developer edits the list. Locally there is no Access; 1 and 2 still apply.

`my_admin_status()` is all an `aal1` session can read: not an admin, enrolling, or active, and whether a factor exists. Enrolling without a factor → enrol; enrolling with a factor, or active with the activated code → enter the code; active without the activated code, or a session checked with another code → not an admin; enrolled but not active → "Waiting for access"; not an admin → "This account doesn't have staff access" and sign out.

**Decision: there is no invite feature.** The lead developer adds and recovers admins with one checklist, used for the first admin, a new one, a returning one, a lost device or a lost password:

1. Add the email to the Access list.
2. If there is no Auth user, create one in the Supabase dashboard (confirmed, with a random password that is not kept). This is one of the hand steps listed in §7.
3. Run `private.open_admin_enrolment(email, name, reason)`. In one transaction it refuses a distributor's email, sets the password to null, deletes every session, factor, non-email identity, sign-in code and pending token (as in §5.1), lifts any ban, and records the admin as enrolling. An old password, session, token or device can no longer get in, before or after step 6 (§5.2).
4. The person opens the admin `/reset-password`, follows the email, sets a password and enrols.
5. **Speak to them** and confirm that they enrolled.
6. Run `private.activate_admin(email, reason)`. It requires enrolling status, a verified email and exactly one verified factor created after step 3, and records that factor as the admin's code.

If email is down, step 4 waits; another admin works meanwhile.

**Every owner-only call, and every `remove_admin`, is reported** by email to the address in `private.owner_contact`, saying who, what and when, with no account details. Owner-only functions need a reason and refuse while that address is empty, except `set_owner_contact`, which tells both the old address (if any) and the new one. The project owner and lead developer are the same person, so this is an **alarm** if somebody gets into that account, not a second check: **nobody independently checks the lead developer's changes, and the project owner accepts that** (30 November 2026). When there is a second person, add their address and have them confirm bank account changes by phone. Because "our bank account has changed" is a common fraud, a new account is always confirmed by calling a known number at Charis or the bank, never from the message that asked for it.

**Removing:** any admin presses Remove access, sees the person's name and email repeated, and gives a reason, which the owner notice includes. `remove_admin` deactivates, bans and deletes sessions, sign-in codes and pending tokens at once, and refuses the last active admin (it locks the table first). The lead developer then removes the email from Access, and compares the Access list with active admins every three months.

### 5.5 The bank account lock

**Decision:** admins can set the bank account, but only to the one the lead developer has locked in the database. Distributors see an account only when the two agree.

- `private.bank_account_lock` (one row): bank name, account name, account number, `required_text` (for example "Charis"). No API role, **including `service_role`**, can read or change it. Migrations never write to it.
- The lead developer sets it, as database owner, with `private.set_bank_account_lock(bank, name, number, required_text, reason)`. It refuses a name that does not contain `required_text`, a number that is not 10 digits, or an empty reason, and writes `private.bank_account_lock_history`. There is no extra secret key: whoever can run this already owns the database, so a key would add something to leak and no protection. Owner access is limited to the lead developer, with a second factor.
- Admins set the account with `set_bank_account`. It is saved only if it equals the lock after removing extra spaces and ignoring letter case. Otherwise nothing changes, the admin is told "This does not match the account approved by the lead developer", an attempt is written to `settings_history`, and a dashboard alert is raised. The lock's values are never shown.
- Phase 3: supermarket invoices follow the same rule. One with money owed is issued, and its PDF downloaded, only while its account equals the ready account; after a change, or once the money received has changed since the copy was issued (owner, 6 December 2026), it appears in the `sm_new_version` queue until an updated copy is issued (`docs/phase-3/ARCHITECTURE.md` §6.1).
- **The account is ready** only while the saved setting equals the lock. If not, no order can be placed, no invoice or revised invoice issued, and no distributor sees any account. Admins see a warning. Both tables are empty at first, which is also not ready.
- **An invoice's account is allowed** only while it equals the ready account. `my_payment_instructions(order_id)` is the only way an account reaches a distributor's screen (the PDF has its own rule, §4.6). It returns the amount to pay (§4.1) and checks all of: own order, approved, current version, PDF ready, allowed account, and payable (§4.1).
- **If the lock is set back** (for example after a typing mistake) and the account is ready again, an admin presses "Tell distributors they can pay" on the same queue, which lists payable orders that were sent the do-not-pay email, have an allowed account, and have had no invoice email since. `notify_can_pay(order_id, expected_version)` sends a new "invoice ready" email.
- **Changing account:** the developer sets the lock. In the same transaction, distributors with payable orders are emailed not to pay until they receive a new invoice. Nobody else is, so a distributor who has paid is not told to pay again. Everything above now hides the old account. An admin enters the new account; ordering resumes. Payable orders whose invoice has another account appear in "Invoices needing a new version", worked out live from the data, so none is missed. **An admin issues each revised invoice by hand** with `issue_revised_invoice` (AC-04.8); the old version is marked superseded and kept.
- Setting the lock and placing an order or issuing an invoice lock the same row, so no invoice can be issued with an account that has just changed.
- If a distributor paid the old account, they can still submit the receipt; an admin checks and decides.
- Emails never contain account details; they link to the portal. **Exception (Decision, 4 December 2026):** a Phase 3 payout email shows the last four digits of the distributor's account that was paid, never the full number.

---

## 6. Data model

All money is stored as **integer kobo** (`bigint`); the UI formats to NGN. All timestamps are `timestamptz`; delivery and credit dates are `date` values in `Africa/Lagos`.

```mermaid
erDiagram
  AUTH_USERS ||--o| DISTRIBUTORS : "has profile"
  AUTH_USERS ||--o| ADMINS : "or is"
  DISTRIBUTORS ||--o| CARTS : owns
  CARTS ||--o{ CART_ITEMS : contains
  PRODUCTS ||--o{ PRODUCT_VARIANTS : has
  PRODUCT_VARIANTS ||--o| VARIANT_PRICES : "priced by"
  PRODUCT_VARIANTS ||--o{ CART_ITEMS : "added as"
  DISTRIBUTORS ||--o{ ORDERS : places
  ORDERS ||--|{ ORDER_ITEMS : "snapshots"
  ORDERS ||--|{ INVOICES : "billed by"
  ORDERS ||--o{ PAYMENT_SUBMISSIONS : "evidence for"
  PAYMENT_SUBMISSIONS ||--|{ SUBMISSION_FILES : attaches
  ORDERS ||--o{ PAYMENT_REVIEWS : "decided by"
  ORDERS ||--o{ PAYMENT_CONFIRMATIONS : "accepted by"
  PAYMENT_CONFIRMATIONS ||--|{ CONFIRMATION_CREDITS : "made of"
  ORDERS ||--o{ DELIVERY_SCHEDULES : "dated by"
  ORDERS ||--o{ DELIVERY_COMPLETIONS : "completed by"
  ORDERS ||--o{ ORDER_EVENTS : "timeline"
  ORDERS ||--o{ NOTIFICATION_JOBS : triggers
```

### 6.1 Tables

**People**
- `distributors` — `id`, `user_id` (unique), `dealer_ref` (unique, `CHR-D-00001` from a sequence, never changes), `contact_name`, `business_name`, `email` (copied from `auth.users`), `phone`, `location_id`, `delivery_address`, `approval_status` (`pending` / `approved` / `declined` / `closed`), `status_message` (what the applicant or distributor is told), `terms_accepted_at`, `terms_version`, `version`, timestamps.
- `distributor_reviews` — admin-only, append-only: `distributor_id`, `outcome`, `customer_message`, `internal_note`, `by`, `at`.
- `distributor_events` — admin-only audit of registration, profile edits and decisions: `distributor_id`, `type`, `actor_id`, `at`, `data`.
- `admins` — `user_id`, `display_name`, `email`, `role` (check `= 'admin'`), `status` (`enrolling` / `active` / `removed`), `enrolment_opened_at`, `activated_at`, `factor_id` (the code checked at activation, §5.4), `removed_by`, `removed_at`. Rows are kept, so past actions keep their name. Changes are written to `settings_history`.

**Catalogue and settings**
- `locations` — states/FCT and LGAs: `id`, `state`, `city_lga`, unique together. Seeded by migration with the 774 LGAs (768 in 36 states and 6 in the FCT); a test checks the counts, and the migration names its source. Admins can add a missing place with `create_location`. Registration, profile and zones use its ids; City/LGA is a picklist.
- `products` — name, category, description, image path, active, `version`.
- `product_variants` — `product_id`, size/variant label, `ordering_unit` (`unit` / `pack` / `carton`), `units_per_ordering_unit` (for example 12, shown as "Carton of 12"), `available`, `min_qty`, `qty_increment`, `version`.
- `variant_prices` — `variant_id` (unique), `price_kobo`, `version`. Separate so that prices can be hidden from applicants.
- `variant_restrictions` — `variant_id`, `zone_id`, `version`: cannot be ordered for that zone (e.g. yoghurt).
- `delivery_zones` — `state`, optional `location_id` (in that state), `charge_kobo` (null = unknown), `enabled`, `version`; `unique nulls not distinct (state, location_id)`.
- `settings` — one row: `lead_time_days` (check `>= 7`), `lead_time_basis` (check `= 'calendar'`), `bank_name`, `bank_account_name`, `bank_account_number`, seller legal and contact details, `charis_tin` (optional, 1 to 40 characters, printed on supermarket invoices and receipts only; owner, 6 December 2026: "Charis's TIN only"), `notification_recipients`, `version`.
- `terms_versions` — `version`, `published_at`, `retired_at`. The latest is shown; any not retired is accepted. Changed only by migration.
- `private.bank_account_lock` and its history — §5.5. `private.owner_contact` — §5.4.
- `settings_history` — written by trigger on every catalogue, price, zone, settings and admin change: table, row id, actor (or "lead developer"), timestamp, old value, new value (PRD §10).

**Ordering**
- `carts`, `cart_items` — one cart per distributor; persists across sessions (AC-03.2). Rows hold only `variant_id` and `qty`.
- `orders`
  - identity: `order_number` (`CHR-ORD-…`), `invoice_number` (`CHR-INV-…`), both from sequences; `distributor_id`; `issued_at`; `idempotency_key` (unique per distributor); `request_hash`; `version` (goes up with every change)
  - status: `status` (enum below), `status_changed_at`
  - amounts (immutable, as placed): `subtotal_kobo`, `delivery_charge_kobo`, `total_kobo`. What is owed is the current invoice version's total. **Decision:** no VAT or tax, and no discounts, in this release; there are no fields or lines for them. The agreed adjustment on an invoice version (§7.4) is the only exception
  - snapshots (`jsonb`, immutable): `buyer_snapshot`, `seller_snapshot` (legal and contact details only, never bank fields), `delivery_address_snapshot`, `lead_time_snapshot`
  - payment: `payment_confirmed_at`, `lead_time_days_applied`, `lead_time_basis_applied`, `earliest_delivery_date` (set by the confirmation that started the clock)
  - delivery: `delivery_date`, `delivered_on` (from the active schedule and completion)
  - attention: `attention_category` (`no_payment_found` / `wrong_receipt` / `short_payment` / `other`) and `attention_message`
- `order_items` — snapshot per line: product name, variant label, ordering unit and units in it, `unit_price_kobo`, `qty`, `line_total_kobo`.
- `invoices` — admin-only: `id`, `order_id`, `version_no` (unique together), `issued_at`, `issued_by`, `reason`, `total_kobo`, `adjustment_kobo` (difference from version 1) and `adjustment_reason` (shown to the distributor), `received_at_issue_kobo`, `bank_snapshot`, `pdf_status` (`pending` / `ready`), `pdf_sha256`, `pdf_ready_at`, `superseded_at`. The row and its file never change apart from the PDF and superseded fields.

**Payments**
- `payment_submissions` — what the distributor *reported*, never updated: `order_id`, `idempotency_key` (unique with `order_id`), `request_hash`, `reported_amount_kobo`, `payment_date`, `payer_name`, `bank_txn_ref`, `note`, `submitted_at` (AC-05.8).
- `submission_files` — `id`, `submission_id`, `storage_path` (unique), `mime_type`, `size_bytes`.
- `payment_reviews` — append-only: `order_id`, `submission_id`, `outcome` (`flagged` / `reopened` / `recorded` / `corrected` / `voided` / `went_ahead`), `reason_category`, `decision` (`exact` / `new_invoice` / `wait` / `refund_due`), `reason`, `customer_message`, `by`, `at` (AC-07.1, AC-07.3).
- `staff_notes` — append-only: `id` (chosen by the app, so a repeat adds nothing), `order_id`, `context`, `note`, `by`, `at`.
- `payment_confirmations` — the acceptance that started the delivery clock: `order_id`, `invoice_id`, `short_reason` (when going ahead without the balance), `confirmed_by`, `confirmed_at`, `lead_time_days`, `lead_time_basis`, `voided_at`. Partial unique index on `order_id` for rows not voided.
- `payment_credits` — money received, as the bank shows it: `order_id`, `bank_txn_ref` (as typed), `ref_key` (normalised), `manual` (true when the bank gave no reference), `manual_reason`, `credit_date`, `bank_amount_kobo` (the whole credit on the statement), `amount_kobo` (the part for this order, never more than the whole), `payer` and `statement_line` (required when manual), `shared_with`, `shared_reason`, `similar_to`, `similar_reason`, `bank_checked` (must be true), `by`, `at`, `corrects`, `voided_at`, `correction_reason`. A correction adds a row and voids the old one (AC-07.5).
- `refunds` — append-only: `order_id`, `amount_kobo`, `refund_date`, `note`, `by`, `at`.

- `order_closures` — append-only: `order_id`, `kind` (`unpaid` / `refunded`), `reason`, `customer_message`, `by`, `at`, `reopened_by`, `reopened_at`.

**Delivery and history**
- `delivery_schedules` — every date ever assigned: `order_id`, `delivery_date`, `customer_note`, `reason` (admin-only, required when it replaces a date that is still active), `set_by`, `set_at`, `voided_at` (AC-08.6).
- `delivery_completions` — `order_id`, `delivered_on`, `received_by`, `completed_by`, `completed_at`, `voided_at`, `correction_reason`. One active row per order.
- `order_events` — the timeline: `order_id`, `type`, `actor_id`, `actor_role`, `at`, `visibility` (`customer` / `internal`), `data jsonb`. Written by every RPC. A `customer` event holds customer-safe data only.
- `notification_jobs` — `event_type`, `order_id` or `distributor_id` or neither (test), `recipient`, `template`, `payload`, `status` (`pending` / `sending` / `sent` / `failed` / `unknown` / `skipped`), `claimed_at`, `last_error`, `sent_at`, `replaced_by`, `seq` (creation order), `order_version` (the order's version when a distributor email was written, §9).
- `admin_notifications` — dashboard notifications, with `read_at`. A "Payment submitted" alert is marked read (no `read_by`) when its order leaves Payment under review, and a new one is raised when the order returns to Payment under review with a receipt (owner, 6 December 2026).

**Phase 2 (Where To Buy)** — `outlet_types`, `outlet_towns`, `outlets`, `outlet_products`, `outlet_events` (append-only, `private.keep_fixed`), `outlet_town_live` (a town's first shop on the website; written only by the `mark_town_live` trigger, never removed); columns and rules in `docs/phase-2/ARCHITECTURE.md` §3. Admin-only read (RLS `admin_read`, views `admin_outlet_list`, `admin_outlet_events`, `admin_outlet_towns`, `admin_outlet_types`); signed-out visitors reach them only through the two search functions. `outlet_towns` and `outlet_types` are in the `settings_history` trigger list.

**Phase 3 (supermarket orders and distributor earnings)** — `sm_accounts`, `sm_branches` (a branch is a Phase 2 outlet), `variant_sm_prices`, `sm_events` (append-only), `sm_orders`, `sm_order_lines`, `sm_invoices`, `sm_returns`, `sm_payments`, `sm_refunds`, `sm_credit_moves`, `payout_accounts`, `payout_account_history`, `distributor_payouts`, `payout_lines`, `payout_checks`; columns and rules in `docs/phase-3/ARCHITECTURE.md` §4. Supermarket orders take their numbers from the same `private.order_number_seq` and `private.invoice_number_seq` as distributor orders (one invoice series), and accounts theirs from `private.sm_account_ref_seq`. Money (invoice total, margin, share, received, balance, paid out, owed, statuses) is worked out by the `sm_*` SQL functions, never stored. `variant_sm_prices` is in the `settings_history` trigger list. `distributors` gains `trusted_phone`, `trusted_phone_set_at` and `trusted_phone_reason`; `notification_jobs` gains the nullable `payout_id` and `about`.

**Phase 4 (For distributors, For supermarkets and Ask Charis)**: `website_answers`, `website_answer_events` (append-only), `unanswered_questions`; columns and rules in `docs/phase-4/ARCHITECTURE.md` §3.

**Phase 5 (business records)** — `br_requests`, `br_category_groups`, `br_categories`, `br_payees`, `br_staff`, `br_loans`, `br_entries`, `br_entry_versions`, `br_files`, `br_months`, `br_month_events`, `br_change_history`; columns and rules in `docs/phase-5/ARCHITECTURE.md` §4. Report figures are worked out by `private.br_*` functions, never stored.

**Money and quantity checks, enforced by the database.** Prices, credits, reported and refunded amounts are above zero. Refunds never exceed what was received. `bank_amount_kobo` is at least `amount_kobo`. Received is the sum of credits not voided. Minimum and increment are at least 1, and allowed quantities are minimum + k × increment. The screens turn typed naira into kobo with whole-number arithmetic (no floating point) and refuse more than two decimals.

### 6.2 Order status

```mermaid
stateDiagram-v2
  [*] --> awaiting_payment: place_order
  awaiting_payment --> payment_under_review: submit_payment
  awaiting_payment --> cancelled: cancel_order
  payment_under_review --> payment_needs_attention: flag_payment
  payment_under_review --> payment_confirmed: record_payment
  payment_under_review --> payment_needs_attention: record_payment (wait for the balance)
  payment_needs_attention --> payment_confirmed: record_payment / go_ahead_short
  payment_needs_attention --> payment_under_review: submit_payment
  payment_needs_attention --> payment_under_review: correct_payment (covers the invoice)
  payment_needs_attention --> payment_needs_attention: record_payment (still short)
  payment_needs_attention --> cancelled: cancel_order (nothing received) / record_refund (close)
  cancelled --> payment_under_review: reopen_order (has a receipt)
  cancelled --> awaiting_payment: reopen_order (no receipt)
  payment_confirmed --> ready_for_delivery: schedule_delivery
  payment_confirmed --> payment_under_review: void_payment
  payment_confirmed --> cancelled: record_refund (close)
  ready_for_delivery --> ready_for_delivery: reschedule_delivery
  ready_for_delivery --> payment_under_review: void_payment
  ready_for_delivery --> cancelled: record_refund (close)
  ready_for_delivery --> delivered: complete_order
  delivered --> ready_for_delivery: reopen_delivery
```

- **Overdue** is derived: `ready_for_delivery` and `delivery_date` before today in Lagos (AC-08.8). Nothing is auto-marked delivered.
- **Staff decide what goes to delivery (Decision).** Moving an order to delivery is always done by hand. A short order is not processed unless an admin deliberately goes ahead without the balance, with a reason; the customer then still owes it. If goods left and the money is later found to belong to another order, Charis settles it outside the app and records a staff note.
- **Balance (Decision).** The balance (§4.1) stays on its own order. Recording more money, a refund or a correction updates it. Charis's message is replaced each time the situation changes (each of those actions asks for a new one while the order needs attention), and cleared when the order is closed or leaves needs attention, including when a correction covers the invoice and the order goes back to *under review* (§7.4).
- **Closing (Decision):** `cancel_order` from awaiting payment, or from needs attention when nothing was received. **Refunding is a manual process:** Charis sends the money back first, then an admin records it with `record_refund`. On its own that only updates the balance; with "close the order" it also closes it as refunded, from payment confirmed, ready for delivery, or needs attention with something received, and voids any schedule. Closing as refunded is **final**. A mistake found later is recorded in a staff note. Neither closing works while under review or delivered. A receipt sent for a cancelled order is kept and shown in the needs-attention queue as "cancelled, receipt received"; the order **stays cancelled** until an admin decides (FR-07). An admin can mark it seen.
- **Reopen (Decision):** one action, `reopen_order`, with a reason, on an order cancelled unpaid. With a receipt it goes to review; without one, to awaiting payment. To leave it cancelled, do nothing. An order closed as refunded cannot be reopened.
- Nothing expires and no stock is reserved (**Decision**).

---

## 7. Business operations (RPC functions)

Every function runs in one transaction, in this order: lock the rows it needs → check the caller (live session, role, approval) **after** the locks → **for keyed functions, look up the key and return the original result** → check the version and status → do the work → write the audit event and any notification job → return the fields the caller may read. Functions are `security definer` with a fixed `search_path`. Every function reads the time once, after taking its locks, from `private.clock_now()`, which is `clock_timestamp()`.

| Function | Caller | Does | PRD |
|---|---|---|---|
| `my_account_status()`, `my_admin_status()`, `my_attempt(kind, order_id, key)` | signed-in | §5.3, §5.4, §4.4 | §3 |
| `register_distributor(profile, terms_version)` | verified email, no profile | creates profile and dealer reference; event; admin alert and email | FR-01 |
| `update_profile(fields)` | pending or approved | changes contact, business, phone, location and address only; event; Phase 3: a phone change also needs a fresh sign-in and is emailed (`docs/phase-3/ARCHITECTURE.md` §6.5) | AC-01.5 |
| `approve_distributor`, `decline_distributor`, `close_distributor`, `reopen_distributor` `(id, expected_version, customer_message, internal_note)` | admin | §5.1; review; event; email. Message required to decline or close. Phase 2: `close_distributor` also takes `hide_linked_outlets` and `shown_outlet_ids` (defaults keep the four-argument call working) | Decision |
| `quote_cart()` | pending or approved | lines and blocking codes (§4.1). Approved only: prices, charge, total, address, and a `quote_hash` over all of it and the ready bank account | FR-03 |
| `place_order(idem_key, quote_hash)` | approved, verified | §7.2; recomputes the quote; if the hash differs returns the new quote and creates nothing (AC-03.6); refuses if anything blocks, including the bank account not being ready (AC-04.6); creates order, items, snapshots and invoice version 1; removes the ordered items | FR-03, FR-04 |
| `my_payment_instructions(order_id)` | approved, owner | the account, if allowed (§5.5); otherwise a wording code (§4.1) | FR-04 |
| `submit_payment(order_id, idem_key, amount, date, payer, ref, note, file_paths)` | approved, owner | awaiting payment, needs attention or cancelled, once any version's PDF has been ready; validates (§4.5); moves the order as §6.2 says; raises the version; admin alert and emails; never touches the delivery clock (AC-05.10) | FR-05 |
| `flag_payment(order_id, expected_version, reason_category, customer_message, internal_note)` | admin | *under review* → *needs attention*. `no_payment_found`, `wrong_receipt` or `other`; `short_payment` is set only by `record_payment`. A message is required (AC-06.9); email | FR-06, FR-07 |
| `record_payment(order_id, expected_version, invoice_id, credits[], decision, adjustment_reason, shared_with, shared_reason, similar_to, similar_reason, manual_reason, customer_message, internal_note, bank_checked)` | admin | §7.4. *Under review* or *needs attention* (not closed); also *confirmed*, *ready* and *delivered*, where it only adds the money and updates the balance. `invoice_id` is the current version. On *under review* with money already recorded, `credits[]` may be empty, to decide on that money (§7.4); email | FR-06, FR-07 |
| `go_ahead_short(order_id, expected_version, reason, customer_message)` | admin | *needs attention*, `short_payment`; → *payment confirmed*, starting the clock; the customer still owes the balance; both texts required; email | Decision |
| `correct_payment(credit_id, expected_version, details, shared_with, shared_reason, similar_to, similar_reason, manual_reason, reason, bank_checked, customer_message)` | admin | replaces a wrong credit under the §7.4 rules; keeps the original and the clock; the balance follows. While the order needs attention a message is required: it replaces Charis's message (§6.2) and is emailed. If the corrected money then covers the current invoice, the order goes back to *under review* for the admin to decide (§7.4); the email says Charis is checking and asks for nothing. Otherwise no message is used and nobody is emailed | AC-07.5, AC-07.6 |
| `void_payment(credit_id, expected_version, reason, customer_message)` | admin | for money put on the wrong order. Not once delivered. Both texts required. Voids the credit; from confirmed or ready also the confirmation and any schedule, → *under review*; email. A later acceptance starts a new clock | AC-07.5 |
| `cancel_order(order_id, expected_version, reason, customer_message)` | admin | §6.2; both texts required; records the closure; event; email | Decision |
| `record_refund(order_id, expected_version, amount, refund_date, note, close, reason, customer_message)` | admin | §6.2; all required, date not in the future, at most what was received and not yet refunded; email | Decision |
| `reopen_order(order_id, expected_version, reason, customer_message)` | admin | *cancelled* (unpaid) → *under review* if it has a receipt, otherwise *awaiting payment*; both texts required; email | Decision |
| `issue_revised_invoice(order_id, expected_version, reason, customer_message)` | admin | payable (§4.1), account ready, and the current version has another account; new version with the same total, old one superseded (§5.5) | AC-04.8 |
| `schedule_delivery(order_id, expected_version, date, customer_note)` | admin | *payment confirmed* and the date rule; → *ready*; email | FR-08 |
| `reschedule_delivery(order_id, expected_version, date, customer_note, reason)` | admin | *ready*, date rule, both texts required; keeps the old date; email | FR-08 |
| `complete_order(order_id, expected_version, delivered_on, received_by, internal_note)` | admin | *ready* and the date rule; → *delivered*; email | FR-09 |
| `reopen_delivery(order_id, expected_version, customer_message, reason)` | admin | *delivered* → *ready*, schedule kept. Both texts required. Keeps the voided completion; email | FR-09 |
| `add_staff_note(note_id, order_id, note)` | admin | any status; a repeated id adds nothing | DASH-03 |
| `notify_can_pay(order_id, expected_version)` | admin | §5.5; payable, current PDF ready, account allowed; email | AC-04.8 |
| `set_bank_account(bank, name, number, expected_version)` | admin | §5.5 | §10 |
| `create_*` / `update_*` for product, variant, price, zone, location; `set_variant_restriction`; `update_settings` (everything except the bank account and terms) | admin | against the version shown; history by trigger. A variant cannot be made available without unit, units in it, price, minimum and increment. Seller details and recipients cannot be emptied. `charis_tin` is optional: an empty value clears it, and a call that does not send it keeps it, so a screen from before it existed never clears it (owner, 6 December 2026) | §10 |
| `remove_admin(user_id, reason)` | admin | §5.4 | §3 |
| `mark_notification_read(id)`, `resend_notification(job_id, confirm_possible_duplicate)`, `send_test_notification()` | admin | §9 | NOT-03/04 |
| Phase 2: `save_outlet`, `publish_outlet`, `hide_outlet`, `delete_draft_outlet`, `save_outlet_town`, `save_outlet_type`, `move_outlet_type`, `admin_outlets_linked_to`, `outlet_problems` | admin | `docs/phase-2/ARCHITECTURE.md` §4.1, §5 | FR-24–28 |
| Phase 2: `search_outlets`, `outlet_places` | anyone (`anon` too) | published shops' public fields only; `Cache-Control: public, max-age=300` | FR-20–23 |
| Phase 4: `website_answers()` (anyone, `anon` too), `record_unanswered(q)` (`anon` only) | signed-out visitors | `docs/phase-4/ARCHITECTURE.md` §4; answers cached 5 minutes, so an edit shows within 10 | FR-43–46 (phase 4) |
| Phase 4: `admin_unanswered_questions`, `save_website_answer`, `dismiss_unanswered`, `dismiss_unanswered_older`, `answer_unanswered` | admin | `docs/phase-4/ARCHITECTURE.md` §5 | FR-45–46 (phase 4) |
| Phase 6: `save_blog_post`, `publish_blog_post`, `unpublish_blog_post`, `delete_blog_draft`, `save_blog_author`, `my_blog_author`, `admin_blog_author_choices` | admin | `docs/phase-6/ARCHITECTURE.md` §5.2 | FR-65 to FR-69 (phase 6) |
| Phase 3: supermarket accounts, branches, orders, delivery, returns, payments, refunds, credit moves, write-offs, distributor links, forfeits and restores, payouts, the payout check and the trusted phone (`create_sm_order`, `record_sm_payment`, `record_payout` and the rest) | admin | `docs/phase-3/ARCHITECTURE.md` §6, §8 | FR-29–36 |
| Phase 3: `set_payout_account` (read back through the `my_payout_account` view) | approved distributor, fresh sign-in | `docs/phase-3/ARCHITECTURE.md` §6.5, §8 | FR-37–38 |

Owner-only functions, in `private`: `open_admin_enrolment`, `activate_admin`, `set_bank_account_lock`, `set_owner_contact`, `mark_pdf_missing` (so Retry can make a lost PDF again). Each writes history and sends an owner notice. **The only changes ever made to production by hand** are these, and: creating an Auth user for a new admin (§5.4), setting or rotating the two kinds of Vault value (function addresses and the webhook secret, with `vault.create_secret` / `vault.update_secret`, written in the runbook, followed by a test notification and a dated note), the Auth settings in §11.1, changing a lost login email (§5.1), the personal data checklist below, and §8's restore. The Access list and Cloudflare settings are outside the database and are changed only as §5.4 and §11.1 say. CLAUDE.md points here.

**Removing personal data (Decision): by hand, on request.** There is no built function in this release. The lead developer checks that no order is open and that any period the law or Charis requires has passed, then, recording each step and the request in a dated note kept with the owner notices: (1) closes the account if it is approved; (2) deletes its receipt files **through the Storage API** (Supabase says SQL leaves them behind); (3) replaces names, email, phone, address, payer, note and free text in the profile, events, snapshots' contact fields, submissions, credits, deliveries, notes, jobs, and the messages and reasons in reviews, closures and confirmations, and (Phase 2) the contact fields of any shop listing that holds their details and its `outlet_events.changes`, and (Phase 4) deletes any `unanswered_questions` row holding their words (`dismiss_unanswered`) and clears their details from any Website answer and its `website_answer_events.changes` (with the same removal setting), and (Phase 3) the person's `payout_accounts` and `payout_account_history` fields and `trusted_phone`, and the `phone_number_called` and `trusted_phone_at_record` numbers on `distributor_payouts`, keeping `distributor_payouts.account_snapshot` (a business record of money sent) with the number cut to its last four digits, for that person's rows only; when a supermarket asks, its contact name, phone and email on `sm_accounts` and the account snapshots on its orders are replaced the same way, and its invoices keep the business name; (4) deletes the Auth user (`distributors.user_id` is nullable, `on delete set null`; actor ids have no foreign key). Supabase's backups age out after 7 days. Amounts, dates, references, order lines and **issued invoice PDFs, with the buyer's name and address on them**, stay as business records (said in the terms; Charis's adviser confirms it before launch). The snapshots' immutability trigger allows only this owner step. It is rehearsed once in stage 6.

**Phase 5 personal data:** for a former staff member or a payee, the same steps also cover the business records listed in `docs/phase-5/ARCHITECTURE.md` §8.4: amounts, dates, kinds, categories and months are kept; names, notes, references and reasons (and their copies inside the version, history and request records) are replaced with "Removed {payee id}"; their files are deleted through the Storage API. A lender's details are not removed while a loan from them is not paid off.

**Phase 6 personal data:** a blog author's name, role, bio and photo are kept on their posts after they leave, by the owner's decision (6 December 2026, D5), and My blog profile says so before they save. A wrong or unconsented picture, and a person named in a post who asks to be removed, follow the removal steps in `docs/phase-6/ARCHITECTURE.md` §9 (files deleted through the Storage API; old words cleared from the blog history with the same removal setting).

### 7.1 Date rules

```sql
earliest_delivery_date :=
  (payment_confirmed_at at time zone 'Africa/Lagos')::date + lead_time_days_applied;
-- e.g. confirmed 1 Oct 14:00 WAT, 7 days → 8 Oct
```

- A delivery date must be on or after the later of `earliest_delivery_date` and today in Lagos.
- `delivered_on` must be on or after the Lagos date of the day the order was placed, and not after today in Lagos. **Decision:** it may be before the earliest date; the true date is recorded.
- A credit date must not be after today in Lagos.
- Lead time and basis are copied at confirmation, so later settings changes never move an order (AC-08.5). Credit dates are never used here (AC-06.6).
- Screens, invoices and emails say "at least {n} days after Charis confirms payment". Invoices always print the number saved at issue, followed by "The lead time in force when payment is confirmed applies"; order screens show `lead_time_days_applied` once confirmed. Only the scheduled date is shown as the delivery date.
- **Decision:** calendar days. Working days are not built.

### 7.2 Concurrency and repeats

- **`place_order`:** locks the bank lock and settings rows `for share`, then the cart row, looks up `(distributor_id, idem_key)`, then locks the cart items and computes the quote from them. Same key and hash → the original order, even though the cart is now empty. Same key, different hash → refused, with a link to the original. A second tab with another key waits, then finds the items gone. Only the items read are removed.
- **`submit_payment`:** locks the order, then looks up `(order_id, idem_key)` **before** the status check. Same request → the original. Different content → refused.
- **Version.** Orders can return to an earlier status, so status alone is not enough. Every admin order function except `add_staff_note` requires `expected_version` to match. On any mismatch, including a repeat of the caller's own successful call, nothing changes and the current state is returned ("Already confirmed by X at …"). `place_order` also locks the distributor row `for share`, and `close_distributor` locks it `for update`, so an order is placed either before the closing or not at all. Every admin function locks the caller's `admins` row `for share` first and `remove_admin` locks it `for update`, so a removed admin's call is refused. `submit_payment` also raises the version, so an admin cannot close or decide an order on a screen that has not shown the new receipt.
- **Bank account.** `set_bank_account_lock` and `set_bank_account` lock the lock and settings rows `for update`; `place_order`, `issue_revised_invoice` and `record_payment` (for a new invoice) lock them `for share`.
- **Lock order** is always the caller's `admins` row, bank lock, settings, distributor, cart or order, then bank credits in sorted order (§7.4).
- **Phase 2 outlets:** the caller's `admins` row, a transaction lock on the saved id (and on name and town), then distributor, outlet type, town, outlet (`docs/phase-2/ARCHITECTURE.md` §5).
- **Phase 5 business records:** the caller's `admins` row, the request key, month locks lowest first, the loan row, staff rows in id order, then the entry or loan row (`docs/phase-5/ARCHITECTURE.md` §6.0).

### 7.3 Delivery zone matching

A row matching the profile's location wins over a row with only the state. No matching row, a disabled row or a null charge blocks checkout. A matched city row never falls back to the state row. Variant restrictions are checked against both the city row and its state row.

### 7.4 Accepting a payment

**Decision:** admins check the bank, talk to the distributor if needed, and decide. The app records the decision; it does not match, split or allocate money. It stops only accidents.

- **The flow.** The admin checks the bank and enters the credits. The app adds them to what was already received and compares that with the current invoice:

| | Exact | Less | More |
|---|---|---|---|
| The admin is asked | nothing | create a new invoice, or wait for the balance? | create a new invoice, or is the customer due a refund? |
| New invoice | – | a version for exactly what was received, with the reason, replaces the old one; balance zero; → *payment confirmed* | the same |
| Not a new invoice | → *payment confirmed* | the invoice stays; shows received and pending; → *needs attention*, `short_payment`. Staff may later go ahead without it | the invoice stays; Charis owes the customer; → *payment confirmed* |

  A new invoice needs the account to be ready (§5.5). Payment confirmed starts the clock once. Scheduling is still done by hand.
- **A correction that covers the invoice (Decision, 3 December 2026).** If `correct_payment` leaves an order that needs attention with nothing owed, or more than owed, it does not accept the payment. The order goes back to *under review*, and the admin decides there as in the table, with no new credit: on *under review* with money already recorded, `record_payment` accepts an empty `credits[]` ("No new money"). Exact → *payment confirmed*; more → a new invoice or a refund due. The clock starts only at that decision. A correction that still leaves money owed keeps the order in *needs attention*.
- **Reference required.** Each credit has a reference, credit date, whole amount and the amount of it for this order. With no reference the admin uses "Reconcile by hand" (below).
- **Phase 3:** the same reference rule spans supermarket payments: `private.check_credits` also searches `sm_payments`, so one bank reference is used once across distributor and supermarket orders unless it is recorded as shared (`docs/phase-3/ARCHITECTURE.md` §6.4).
- **Reference already used.** `ref_key` is the reference in upper case with everything except letters and digits removed, and cannot be empty. If it is on a credit, not voided, of another order, the call is refused and names that order. The admin may repeat it with that order in `shared_with` and a `shared_reason`, for one transfer that covers several invoices. If yet another order has used it since, the call is refused again. That is the only way one credit can be on two invoices (AC-06.8). The same reference twice on one order is refused, and two manual credits on one order with the same date and whole amount need a `similar_reason`.
- **Never more than the credit.** The parts of one credit (the same reference, or the same date and whole amount when there is none and it is not acknowledged as different) not voided, leaving out orders closed as refunded, may not add up to more than the whole credit. The call is refused and the screen shows what is already used.
- **No reference.** On "Reconcile by hand" a credit may be manual, with payer, statement line and reason. If another order has a credit, not voided, with the same date and the same whole bank amount, and either has no reference, the call is refused and names it; the admin may repeat it with that order in `similar_to` and a `similar_reason` saying why it is a different credit. Labelled "Manually reconciled" everywhere.
- **Race.** Before checking, `record_payment` and `correct_payment` take transaction advisory locks, in sorted order, on every `ref_key` and on every (credit date, whole bank amount) involved, old and new.
- A voided credit never blocks another order.

---

## 8. Files and storage

| Bucket | Access | Contents | Rules |
|---|---|---|---|
| `receipts` | **private** | payment evidence | path `{distributor_id}/{attempt_key}/{file_uuid}`; insert only, own folder, approved only; no browser read, update or delete; 10 MB; `application/pdf, image/jpeg, image/png` |
| `invoices` | **private** | one PDF per invoice version | path `{invoice_id}.pdf`; written once by `invoice-pdf`; no browser access. A supermarket receipt is never stored: `invoice-pdf` makes it on each staff request (`docs/phase-3/ARCHITECTURE.md` §6.1) |
| `product-images` | public read | catalogue photos | write by admins only |
| `blog-images` | public read | Phase 6 blog pictures and author photos | paths `posts/{uuid}.(jpg\|png)`, its `-card` copy, `authors/{user id}/{uuid}.(jpg\|png)`; insert only, admins only; no update or delete; 5 MB after shrinking; `image/jpeg, image/png`; not in the backup, so staff keep the original photos; see `docs/phase-6/ARCHITECTURE.md` §8 and §9 |
| `records` | **private** | Phase 5 receipts and loan agreements | path `{admin user id}/{request key}/{file uuid}`; insert only, own folder, admins only; no browser read, update or delete; 10 MB; `application/pdf, image/jpeg, image/png`; opened only through `get-record-file`; not in the backup (owner, 6 December 2026), see `docs/phase-5/ARCHITECTURE.md` §8 |

**Viewing.** Signed links work for anyone who has them until they expire, which AC-05.9 does not allow, so none are used. `get-receipt` and `invoice-pdf` are called with the user's own session. Each asks the database as that user (`can_read_receipt`, `can_read_invoice`, or `can_make_invoice_pdf` to make one; §5.2), and only then reads the file with the server key and streams it with `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`. The address alone returns 401. Nothing can stop a permitted person sharing a file they downloaded. Emailed links always go to a page that requires sign-in (NOT-05, NOT-06).

**Backup (Decision): Supabase's own.** The production database is on Supabase's paid plan, which backs it up every day and keeps 7 days. We build no backup system of our own. Supabase's backups do not include stored files (receipts and invoice PDFs), only the database records about them. The project owner accepted this on 30 November 2026:

- **What is backed up:** order, invoice, payment and bank credit records. Restoring a backup loses any records made after it.
- **A lost invoice PDF** can be made again from its saved invoice: the lead developer runs `mark_pdf_missing` (§7), then Retry. The new file may not be byte-for-byte the same as the one sent. A lost supermarket invoice PDF: staff use "PDF file missing" on the order (`remake_sm_invoice_pdf`), which makes it again from the saved version and records the new fingerprint (owner, 6 December 2026).
- **A lost receipt** cannot be recovered. A payment is confirmed from the bank, not the receipt. If one is lost before review, Charis checks the bank and asks the distributor for it again. The PRD rule to "retain the original" when a receipt is wrong does not cover this kind of loss.
- **After a restore,** a receipt uploaded since the backup may still be in storage with no record pointing to it, and a file deleted since the backup does not come back.
- **Revisit this** if Charis needs receipts as dispute, audit or tax evidence.

**If data is ever damaged:** put up the maintenance page, restore the latest good backup in the Supabase dashboard, and before reopening an admin checks every open order against the bank and cancels, with a message, any that is not certain. The lead developer moves the order, invoice and dealer number sequences forward so no number is used twice, and runs `check:auth`. Admins then re-check published and hidden Where To Buy shops, (Phase 6) the Blog list against the website, publishing again what should be live (`docs/phase-6/ARCHITECTURE.md` §9), and (Phase 4) the Website answers, since changes after the backup are lost; unanswered questions since the backup are gone. Phase 3: supermarket invoice PDFs are not in the backup, so each current one is re-made with `issue_sm_invoice_copy`; `private.sm_account_ref_seq` is moved forward too; and before any supermarket work or payout, every supermarket order, delivery, return, payment, refund and write-off made since the backup is re-entered from the invoices sent, the delivery notes and the bank statement, each account's balance checked against them, and every distributor payout since the backup checked against the bank statement and re-entered if missing (`docs/phase-3/ARCHITECTURE.md` §13.1).

**Phase 5 after a restore:** in this order, before any new record: finish the Phase 1 and Phase 3 re-entry and bank check above; write down, from the Months CSV kept outside the system, every month that was locked at the time of loss; reopen with the reason "Restored from backup" every month that came back locked and has records to re-enter; re-enter the Phase 5 records made since the backup; then lock again every month that was locked at the time of loss (with no saved CSV, every past month that has records), and run `check:auth` (`docs/phase-5/ARCHITECTURE.md` §8.3).

---

## 9. Notifications

```mermaid
sequenceDiagram
  participant D as Distributor
  participant DB as Postgres (submit_payment)
  participant Q as notification_jobs
  participant F as Edge Function send-notifications
  participant R as Resend
  D->>DB: rpc submit_payment(...)
  DB->>DB: insert submission, status → under review, order_event
  DB->>Q: insert jobs (admin email, distributor email)
  DB->>DB: insert admin_notifications
  DB-->>D: OK (committed)
  Q->>F: database webhook with job id (after commit)
  F->>Q: claim: pending → sending
  F->>F: still the latest, order unchanged?
  F->>R: send email (idempotency key = job id)
  F->>Q: sent / failed / unknown / skipped
```

- Jobs are created inside the business transaction. An email failure can never undo the business event (NOT-02).
- **Webhook.** A migration creates triggers on `notification_jobs` and `invoices`, using `pg_net`. Function addresses and a webhook secret are read from Supabase Vault. If one is missing, or queuing the call fails, the trigger catches it and leaves the row `pending`; it never fails the business transaction. `get-receipt` uses the caller's session, checked by the function. `send-notifications` has gateway JWT checking off, compares the secret header and refuses everything else; `invoice-pdf` also has gateway JWT checking off and checks for itself: that secret (make only), or a user session (make and download). Both take only an id. `pg_net` holds the header briefly in its queue table, so this secret is used for nothing else. To rotate it: set the function secret, set Vault, send a test notification, then resend anything that became unsent in between.
- **Claim.** `claim_notification_job` changes `pending` to `sending` for one caller, after making the checks below **inside the database**, or marks the job `skipped`. The function that sends never needs the bank lock. A repeated webhook claims nothing and stops.
- **Outcomes.** A definite refusal from Resend is `failed`. A timeout, server error or lost response is `unknown`. A retry within the function reuses the same Resend idempotency key (kept 24 hours), and is made only if `recheck_notification_job` says the job is still the latest and still true; otherwise the job is left `unknown` with the reason, and is not offered for resending.
- **Content.** Emails use the job's saved `payload`. The app's own text in an email never states an account or an amount to pay; it says to check the portal (Charis's message is included as written). **Exception (Decision, 4 December 2026):** the Phase 3 payout emails (recorded, corrected, voided) state the amount and the last four digits of the account paid, and the `share_due` email states the net amount owed to the distributor (the owner approved the email with an amount, 6 December 2026). Phase 3 adds the distributor emails for a payout recorded, corrected or voided, a payout account changed, a phone changed and a trusted phone set by staff (`docs/phase-3/ARCHITECTURE.md` §11), and (owner, 6 December 2026) a supermarket branch linked and money due (below); supermarkets are emailed nothing.
- **"Contact Charis now" (owner, 6 December 2026).** The payout account changed, phone changed and trusted phone emails end "If this wasn't you, contact Charis now on {contact phone} or {contact email}.", using the contact phone and email in the settings (only the one that is set, or the website's contact page, foodsfromcharis.com/contact, if neither is). `private.distributor_email` adds them.
- **Branch linked and money due (owner, 6 December 2026).** Two distributor emails, queued by deferred triggers when the transaction commits, never with bank details:
  - `branch_linked` (about `branch`), when a supermarket branch is linked to an approved distributor. Subject "A supermarket branch is linked to you"; text "Charis has linked {account, branch, label} to you. Its orders, and your share of each, will show in the portal under My supermarkets.", plus "Branches linked to you now: {list}." when more than one is linked, so the newest email, which replaces an older unsent one, loses nothing. Still true while that branch is linked to that distributor and the distributor is approved.
  - `share_due` (about `share_due`), when what Charis owes a distributor changes. Subject "Money is due to you from a supermarket"; text "A supermarket has paid its invoice {invoice number} in full. Charis now has {net due} due to you from supermarket orders." when the net rose because that order became due (there is no baseline, or the net is above it), otherwise, including every fall, only "Charis now has {net due} due to you from supermarket orders.", then "Charis pays it into your payout account and will phone you to confirm this account before paying." (with "Add your payout account under Profile in the portal so Charis can pay you." when none is saved) and "See the details in the portal under My supermarkets." The figure is the net (owner, 6 December 2026): what Charis will actually pay, the shares due less any adjustments still owed back (the sum of `sm_owed` over orders that are due or adjusted, never below ₦0), the same figure the portal shows as "Due to you"; with a net of ₦0 or less no email is queued. It saves that amount (`payload.due_kobo`) and is still true only while the distributor is approved and the net is exactly that amount, so it never says Charis owes more than it does. **When it is sent (owner, 6 December 2026):** the check runs for the distributor at commit whenever one of their supermarket orders changes (due or adjusted), a payout is recorded or voided, or a settlement is made or undone. Its baseline is the latest share_due email, not skipped, created after the distributor's latest payout still standing or settlement made on its own and still standing (a voided payout, the settlements a "they kept the money" void creates, and an undone settlement count as never made, so such a void with an unchanged net sends nothing). A new email is queued when there is no baseline or the net differs from it, so a rise and a fall are both told: "Send 'Charis now has ₦70 due to you' when it goes down but is still above ₦0. If it falls to ₦0, send nothing new; the portal shows it, and any payout email explains it." A newer email replaces an unsent older one.
- **Only the latest email can be sent (Decision, 3 December 2026; NOT-01).** A distributor email can be sent, or resent, only while it is the newest distributor email for its order, and the order has not changed since it was written. Each job saves the order's `version` (`order_version`), and every order change raises it (§6.2). An email that tells the distributor how to pay ("invoice ready") also needs the current invoice's account to be allowed, and "do not pay until you receive a new invoice" needs it still not allowed (§5.5); a bank change does not raise the order version. Account emails (approved, declined, closed, reopened) follow the same rule per distributor: the newest one, for the latest review. Writing a newer distributor email marks older unsent ones (`pending`, `failed`, `unknown`) as replaced by it; a `pending` one becomes `skipped` with "A newer email replaced it". So an order never has more than one email waiting, and a closed order's newest email is its closing email, or the cancelled-order receipt email if a receipt arrives after cancelling. One rule covers every template, with no list per email.
- **Later emails restate the current position (Decision, 3 December 2026).** Because a newer email replaces an unsent older one, each distributor email repeats the key earlier facts that are still true when it is written, so whichever email arrives tells the current position. "Delivery date set", "new delivery date", "delivered" and "delivery record corrected" also say the payment is confirmed. "Further payment recorded" and "refund recorded" add the position from the order's status (`private.position_words`): confirmed with the earliest delivery date, confirmed with the delivery date, confirmed and delivered on a date, Charis is checking the payment, or check the portal for what Charis needs. On a confirmed, scheduled or delivered order where received less refunded is below the current invoice total, these and the delivery emails add "You still owe Charis money. Check the portal for your balance." (`private.balance_words`, no amount). Voiding a credit on an order that stays waiting on the distributor sends "Payment removed" with what the distributor needs to do, never "You do not need to do anything now". "Invoice ready" is written only for a revised invoice (version 2 or later) whose PDF finishes while its account is allowed, so it never replaces "do not pay until you receive a new invoice". "Invoice ready" and "you can pay" for an order waiting on the distributor (`private.pay_words`) add "If you have already paid, do not pay again: send another receipt" (no payment found) or "Check the portal for what is pending before you pay" (short payment). The added words never state an account or a new amount (§5.5, NOT-01).
- **Payment corrections on a confirmed order (Decision, 3 December 2026).** `correct_payment` emails the distributor only while the order is waiting on them (`payment_needs_attention`). A correction on a confirmed, scheduled or delivered order sends no distributor email; the portal shows the new position.
- **Which distributor emails are sent (Decision, 4 December 2026).** Payment confirmed (and further payment recorded), delivery date set or changed, delivered, delivery record corrected; Charis needs something (no payment found, another receipt, balance pending, payment corrected or removed while waiting on the distributor); the bank change ("do not pay yet", then the revised invoice or "you can pay"); order cancelled, refunded or reopened, refund recorded, and a receipt after cancelling; account approved, declined, closed or reopened. Not sent, because the distributor sees them on the site: the first invoice of a new order, "we received your receipt", and "new invoice, nothing more to pay". Staff still get "payment submitted".
- **History (Decision, 4 December 2026).** Every job stays in the database. A sent email is never sent again. An order's, a distributor's and the All emails lists show only emails that were sent, as a record with no Resend.
- **Staff and owner emails** are outside this rule. The admin "payment submitted" and "receipt after cancelling" emails are sent while that submission is the latest and the order is still under review (or still cancelled); "new application" while the application is pending; owner notices (§5.4) and the test email always.
- **Admin view.** "Unsent emails" on `/notifications`, and the count on the admin home, list emails where `public.can_resend` is true: `failed`, `unknown`, `pending` older than 5 minutes or `sending` older than 10 minutes, not replaced, and still true (NOT-03). Only these have Resend. A failed or unknown email that a newer email replaced, or whose order has moved on, leaves the list and the count (Decisions, 3 and 4 December 2026); the portal shows the current position. "Sent" is shown as "Accepted by the email provider".
- **Resend.** `resend_notification` locks the order and the old job, refuses one already replaced or skipped, and refuses a distributor email that is no longer the latest or whose order has changed: the admin is told "A newer email or a later change has replaced this one. The portal shows the current position.", and an unsent one is marked `skipped` ("The order changed"), so it leaves the unsent list and the home count; a sent one stays in the history unchanged. Otherwise it creates a new job with the same payload, linked with `replaced_by`, and the admin is told it is queued; the list then shows when the email provider accepts it. The recipient is looked up again, so a corrected address works; both stay recorded. Owner contact alarms keep their saved recipient. A stale `pending` job is marked failed first. For `unknown` or stale `sending`, the admin is told the first may have arrived and must confirm. A `sent` email is refused ("This email was sent. Sent emails are kept as a record and are not sent again."); after a bounce, staff contact the distributor directly (Decision, 4 December 2026). The still-true check applies to staff and owner emails too.
- The dashboard notification exists independently of email (NOT-04). Verification and password emails come from Supabase Auth and create no job: the sign-in screen offers "send again", and the email owner's daily check (§11.1) covers them.
- **`EMAIL_MODE`** must be set: `send`, `log` (records the email and marks it sent) or `fail`. The function refuses `log`, `fail` and a changed `RESEND_BASE_URL` unless `APP_ENV=local`, and marks the job failed if a needed variable is missing. Local Auth emails go to the local Supabase inbox.
- With no recipients, the admin email job is saved as `failed` with that reason and the event still succeeds.
- Links use `PORTAL_URL` for distributor emails and `ADMIN_URL` for admin emails.

---

## 10. Scheduled jobs

None in release 1. Emails are sent when their job is saved (§9), and overdue deliveries are a query (`delivery_date < today` in Lagos time), not a job. Receipt clean-up is left out (§1.1).

---

## 11. Environments and deployment

### 11.0 Local first

Everything is built and tested locally. Nothing is deployed until the full journey (PRD §13) passes on the local stack, except the hosted proof in §13.

| | Local (build and test) | Production (at launch) |
|---|---|---|
| Portal | `npm run dev` (all three apps) or `npm run dev:portal` → `http://localhost:5173` | Cloudflare Worker `charis-portal` → `distributors.foodsfromcharis.com` |
| Admin | `npm run dev` or `npm run dev:admin` → `http://localhost:5174` | Cloudflare Worker `charis-admin` → `admin.foodsfromcharis.com`, behind Access |
| Public website | `npm run dev` or `npm run dev:website` → `http://localhost:5175` | Cloudflare Worker `charis-website` → `foodsfromcharis.com` (from launch, §11.4; until then the old `charis-website` repo on Vercel) |
| Database, sign-in, storage, functions | Supabase CLI (`supabase start`, runs in Docker): Postgres, Auth, Storage, Edge Functions and a local mail inbox | Supabase project `charis-platform-prod` (Pro plan) |
| Links between the apps | In dev mode (`import.meta.env.DEV`) the portal's and admin's links to the website go to `http://localhost:5175` (`packages/shared/links.ts`) and the website's "Become a distributor" to `http://localhost:5173/register` | Built apps use `https://foodsfromcharis.com` and `https://distributors.foodsfromcharis.com` |
| Email | `EMAIL_MODE=log` (recorded, not sent); Auth emails in the local inbox | Resend |
| Data | `supabase/seed.sql`: test products, distributors in each status, two admins, and a marked test bank account in the lock and the settings | Real |

Local setup needs Node.js, Docker Desktop and the Supabase CLI. `npm run db:reset` rebuilds the local database from the migrations and seed, then sets the test passwords and webhook secret from `.env.local`, so every test run starts clean. Google sign-in can be tested locally once a Google OAuth client is created; until then, email sign-up covers the same journey.

**Before launch**, also check the production builds locally: `npm run build` for each app, then `npx wrangler dev` in each app folder serves the built files with the same Cloudflare settings production will use, including the page-refresh routing.

### 11.1 Launch

**Gates.** All must be recorded as met, by a named person, before step 1:

| Gate | Needed |
|---|---|
| Business settings | Approved prices, units, minimums, zones and charges, seller details, bank account, notification recipients, terms and privacy notice (checked by a lawyer before distributors register) |
| Decisions | The project owner has read the delegated decisions in §14 and changed any they disagree with |
| Design | Charis has reviewed the screens on phone and desktop (DES-10) |
| Wording | No screen, email, PDF or terms text contains a square-bracket placeholder, and every row of the wording table in §4.1 has been seen on a screen and agreed |
| Evidence | Every check in §12 has run and passed locally, and the hosted proof in §13 has passed |
| People | The lead developer's own logins and second factor, with recovery codes kept offline, for Supabase, Cloudflare, GitHub, Resend and Squarespace; at least one admin; a named person for the daily email check and uptime alerts. There is no backup for the lead developer: while they are unavailable nobody can change the bank account, recover an admin, release or restore. The project owner accepts this and will name a backup when there is one |
| Facts | Every item in "Facts only Charis can supply" (§14) entered |
| Operations | Supabase's paid plan is ready to turn on for the production project when it is created in step 3 (its first daily backup is checked and restored in step 8); expected daily email volume checked against Resend's current limits |
| Google | OAuth client configured and tested, or the project owner has agreed in writing to launch without it |

Then, in this order:

1. Move the domain's DNS to Cloudflare (§11.3). This does not move the website.
2. Verify the Resend sending domain.
3. Create the production Supabase project on the paid plan. `supabase/seed.sql` is never run against it: `db push` does not run it, and it stops unless the database is local. Work through the configuration table below. Run `supabase db push` and deploy the Edge Functions. Run `private.set_owner_contact` and confirm that its notice arrives. Set up the uptime check, including reading one row of `locations` with the publishable key, and see it pass and fail once.
4. Create the Cloudflare Access application for `admin.foodsfromcharis.com`, then the admin Worker with its `workers.dev` and preview addresses off. Attach `admin.` and confirm that an unlisted person is refused.
5. Add the first admin with the checklist in §5.4. The lead developer sets the bank account lock; an admin enters the same account and the approved settings.
6. Create the portal Worker and attach `distributors.`.
7. **Production smoke check**, creating no distributor or order: `/version.json` on the portal and admin shows the released commit (and on the website's `workers.dev` address; the website's domain moves in step 9); deep links refresh; sign-in pages work; an anonymous call to each table, view and function is refused, except reading `locations` and calling `search_outlets`, `outlet_places`, `website_answers` and (Phase 6) the four blog functions (Phase 4: `record_unanswered` is checked here by its grants only and never called in the smoke check; the one real question at step 9 is the only production write of that kind, `docs/phase-4/ARCHITECTURE.md` §9; a `curl` of `website_answers`; the unanswered write is proven on the local stack, since no test data goes into production; at step 9 the `curl -i` and edit-timing checks use a real answer edit during the owner's read-through); admin sign-in requires the code; an admin password reset works through the code; an account different from the lock is refused; `send_test_notification` arrives and shows as accepted; a verification email arrives for a Charis address that does not then register; the unsent list is empty; `npm run check:auth` passes.
8. Check in the Supabase dashboard that the first daily backup exists. Restore it once into a separate project, check it opens, and delete that project. No distributor is invited and no real order is taken until this restore has passed.
9. **Public website.** Before this, `docs/phase-2/ARCHITECTURE.md` §8 steps 4 to 6 are done (the gate: `outlet_places` in production returns Port Harcourt with 9 outlets), so Where To Buy is never empty on launch day. Do `docs/phase-4/ARCHITECTURE.md` §9 (the owner has read and agreed the Website answers; Charis's adviser has confirmed the Ask Charis privacy line; the earnings terms are in the distributor terms; `website_answers()` and its header checked with `curl -i`; the uptime keyword check added). Release the "Distributor sign in" link in the website and portal footers, next to "Become a distributor", in this order: 9a, the one real question, 9b, 9c. (9a) turn on `showFooterSignIn` in `apps/website` in one release and check it on the `workers.dev` address; (9b) attach the domain, below; (9c) in a second release, turn on `apps/portal`'s own switch (the apps share no code); 9c is done when the portal's `/version.json` shows the new commit and the live portal footer, signed out at desktop and 375px, shows Distributors and Supermarkets opening the right website pages and Distributor sign in opening the portal sign-in page (checked by hand and recorded on the launch PR) (for sign in, owner, 6 December 2026: "Footer only: add it to the footer next to 'Become a distributor'; the top menu stays as it is now"; the website's footer sign-in link has its own test in 9a); nothing is added to the menu. The For distributors page's "Become a distributor" and "Distributor sign in" buttons and the footer's "Become a distributor" are already in place (Phase 4). Check the website's links on the `charis-website` Worker's `workers.dev` address (9a). Then, on that address, send the one real question (`docs/phase-4/ARCHITECTURE.md` §9 Recording); if it does not appear in Questions with no answer within a minute, stop here, before 9b, and fix forward. Then do §11.4 steps 4 to 6: check that the old repo is still archived at `8833272` (copy any urgent fix into `apps/website` and archive it again), attach `foodsfromcharis.com` and `www` to the Worker, and check the live site, including the checks in `docs/phase-2/ARCHITECTURE.md` §8 step 7 (this step is that step 7). Turn the portal's switch on only after `foodsfromcharis.com` is attached and the live site checked, so its Distributors and Supermarkets links never point at the old site; to undo the launch, turn both switches off again along with the Worker rollback.
10. Signed out, at desktop and 375 px, check that the For distributors page's two buttons and the footer's "Become a distributor" and "Distributor sign in" on the live `foodsfromcharis.com` open the right portal pages, and that the top menu has neither a sign-in nor a "Become a distributor" link, that the portal's links back reach real pages, and that Where To Buy still works; compare the screens named in DES-05 with the live website at the same sizes. The lead developer watches the first authorised real order through every step, including its PDF and each email. No test orders are created in production.

The website's move to Cloudflare (§11.4) is done in the same launch window as the portal (**Decision**, owner, 5 December 2026, replacing the earlier "later, separately"): its Worker is built and checked on `workers.dev` before launch day, and the domain moves on launch day in step 9, after the portal checks in step 7 pass.

| Configuration | Where | Local | Production | If missing |
|---|---|---|---|---|
| `VITE_GOOGLE_ENABLED` | Worker build variable | `.env.local` | `true` once the Google gate is met | Google button hidden |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (the project's **publishable** key) | Worker build variables | `.env.local` | project values | build fails: `vite.config.ts` stops unless both are present. In Workers Builds (its `WORKERS_CI` variable is set) the first must be `https`; elsewhere it must be localhost or 127.0.0.1 |
| `APP_ENV`, `EMAIL_MODE` | function secrets | `local`, `log` | `production`, `send` | job marked failed |
| `RESEND_API_KEY` | function secret | not used | set | job marked failed |
| `PORTAL_URL`, `ADMIN_URL` | function secrets | localhost | site addresses | job marked failed |
| `WEBHOOK_SECRET` | function secret **and** Vault | `.env.local` | random value | function refuses; job or invoice shows as not ready |
| Function addresses | Vault | local address | project address | job shows as unsent |
| Server key: `SUPABASE_SECRET_KEYS` (the legacy service-role key is not used) | given to Edge Functions by Supabase | same | same | function fails |
| Management token (read-only if Supabase offers it), CLI login, database password | password manager | not used | `check:auth`, `db push` | command stops |
| `RESEND_BASE_URL` | function secret | the stand-in | never set | Resend's own address |
| Auth: SMTP, site URL (the portal), redirect list (both sites, no localhost), email confirmation on, 12-character passwords, current password required, recent sign-in required, rate limits, TOTP on, secure email change on, manual linking on, 1-hour links | `config.toml` / dashboard | local | recorded values | `npm run check:auth` reads the project's settings through Supabase's management API, and the triggers, policies, grants (including Phase 2's and Phase 4's four `anon` functions, Phase 6's four blog functions and its public `blog-images` bucket with its admin insert-only policy, and `anon`'s statement timeout, and Phase 5's private `records` bucket with its insert-only policy and no read grant, `anon` refused on every `br_*` and `admin_br_*` object, and `get-record-file` refused without a session) and buckets (§8), compares them with the recorded values and fails on any difference. It runs in the smoke check and every release |
| `EMAIL_FROM` | function secret | local value | a sending address on the verified domain | job marked failed |
| `private.owner_contact` | database, by its owner | seed | lead developer | owner-only functions refuse |
| Google OAuth client | Auth provider | optional | set | see the Google gate |
| Bank account lock | database, by its owner (§5.5) | seed | lead developer | ordering paused |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SITE_URL` (Phase 6) | the website Worker's runtime variables, set in the Cloudflare dashboard and kept by `keep_vars` | `apps/website/.dev.vars`, written from `.env.local` | the production project address (`https`), its publishable key, `https://foodsfromcharis.com` | `/blog` pages are served without their own share tags; the sitemap and RSS answer 503 (`docs/phase-6/ARCHITECTURE.md` §7.4) |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` for `apps/website` | the website Worker's build settings | `.env.local` (shared with the other apps) | the production project address and publishable key | the build stops (the same check as the other apps) |

**Releases after launch.** Only the lead developer releases. **Workers Builds deploys the `release` branch, not `main`**, with non-production branch builds off, so merging to `main` deploys nothing. `release` is restricted to them, and only ever fast-forwarded from `main`.

1. Apply the pending migrations to a local database built from the **live** migration set and filled by the journey test, then run the §12 checks against both the live and new app code.
2. From a separate release checkout, the only one linked to production, print the linked project and confirm it. Never run `supabase db reset` there.
3. Check that today's Supabase backup exists.
4. `supabase db push`. Migrations only add, so the live apps keep working; a removal waits for a later release after the apps stop using it. Migrations are the only way the schema changes (CLAUDE.md).
5. Deploy each changed Edge Function. Functions accept the previous job and request shapes. Check with `send_test_notification`.
6. Move `release` to the tested commit, which builds and deploys.
7. Success means `/version.json` (written by the build) shows that commit on each site (every move of `release` rebuilds all three: portal, admin and website) and the smoke check passes. A failed watch or build on one site is a failed release.
8. **If it fails:** redeploy the previous commit's Edge Functions, and roll the Worker back in Cloudflare (it does not touch the database), then commit a revert on `main` and fast-forward `release` to it. Fix a bad migration with a new forward migration. Restoring a backup is the last resort, because it loses later records.

Workers Builds settings (root directory: repository root; `wrangler` is a pinned dev dependency):

| Worker | Build command | Deploy command |
|---|---|---|
| `charis-portal` | `npm ci && npm run lint && npm run typecheck && npm run build -w apps/portal` | `npx wrangler deploy --config apps/portal/wrangler.jsonc` |
| `charis-admin` | `npm ci && npm run lint && npm run typecheck && npm run build -w apps/admin` | `npx wrangler deploy --config apps/admin/wrangler.jsonc` |
| `charis-website` | `npm ci && npm run lint && npm run typecheck && npm run build -w apps/website` | `npx wrangler deploy --config apps/website/wrangler.jsonc` |

One `package-lock.json` is committed, versions are pinned, and `.node-version` fixes Node for local and Workers Builds. Each app has `dev` and `build` scripts. Still to add as launch work, for all three apps: the `wrangler.jsonc` files, `wrangler` as a pinned dev dependency, and the build step that writes `/version.json`.

**When something breaks.** A free external uptime check emails the uptime owner and cover about the portal, the public website's home page and Supabase's Auth health address, and (Phase 2) runs a keyword check that `outlet_places` in production returns at least one place, because an empty Where To Buy page looks like a normal "no shops" state, and (Phase 4) the same kind of check that `website_answers` returns at least one answer, because an empty list makes Ask Charis say "I don't have an answer" to everything, and (Phase 6) keyword checks that a chosen live blog post's page carries its own `og:title` and that `/sitemap.xml` contains `<urlset`, because a failing Worker looks like a normal page (`docs/phase-6/ARCHITECTURE.md` §10.3). The weekly look also notes the number of live blog posts (`docs/phase-6/PRD.md` §1). The admin site is behind Access, so staff use is its check. **Every day orders are open, the email owner opens the admin home** and clears or passes on applications, payments under review, needs attention and overdue deliveries; each queue shows the age of its oldest item and highlights anything older than 24 hours. Phase 3 adds the supermarket tiles (`admin_sm_queue_counts`: Supermarket invoices not ready, Supermarket invoices needing a new version, Supermarket delivery date passed, Charis holds supermarket credit, payout details changed, no trusted number, payout check overdue), and Phase 4 adds "Questions with no answer: list full", shown only when 5,000 are kept (and **once a week** (the weekly look; twice a week in the first month after launch, the team's choice in `docs/phase-4/PRD.md` §11), even when no orders are open, the admin opens Website answers' Questions with no answer and, for the first three months after launch, counts that month's new applications and Supermarket-form emails, noting them with the date in the weekly-look log, a running dated note the admin keeps with the other §11 manual-step records, and noting if no new unanswered question has arrived in 30 days, which may mean recording has stopped), and **once a week** the admin compares the bank statement with the recorded distributor payouts and records the check (`docs/phase-3/ARCHITECTURE.md` §11). They also look at the unsent count, invoices not ready, and Resend's failed and bounced list (which also covers sign-up email), weekends included when orders are open, with cover named when there is somebody. A scheduled alert is deliberately left out. Workers Builds failure emails go to the lead developer.

| Failure | What people see | Found by | What to do |
|---|---|---|---|
| Site down or bad build | error or blank page | uptime check, build email | roll back the Worker |
| Public website down or blank | `foodsfromcharis.com` shows an error or a blank page | uptime check on the home page, build email | roll back the `charis-website` Worker (before §11.4's step 7, point the domain back to Vercel) |
| Supabase down | sign-in and data fail | uptime check | check its status page; treat no payment as confirmed by phone; resume when back |
| Where To Buy empty or failing (Phase 2) | the website shows no shops or its error state | uptime keyword check on `outlet_places` | check the last outlet changes and grants; republish or fix forward. If the public calls are being abused, a migration revokes `anon` execute on them (`docs/phase-2/ARCHITECTURE.md` §4) |
| Ask Charis not loading, or unanswered questions flooded (Phase 4) | the box says "isn't available"; or the admin's Questions with no answer shows the full-list notice | uptime keyword check on `website_answers`; the full-list notice | check the last answer changes and grants; fix forward. If `record_unanswered` is abused, a migration revokes `anon` execute on it and updates `check:auth`'s recorded grants and the pgTAP grant lists in the same change (the box ignores its failure), and staff use Dismiss all (`docs/phase-4/ARCHITECTURE.md` §4) |
| Blog share cards, sitemap or RSS failing (Phase 6) | shared posts show the plain site card; the sitemap or RSS answers 503 | uptime keyword checks; staff's check after publishing | read the Worker's errors in Workers Logs, check the website Worker's variables and the last website release; roll the Worker back if the release broke it (`docs/phase-6/ARCHITECTURE.md` §7.2, §7.4, §10) |
| Email down, or sign-up email not arriving | unsent count; Resend's list | email owner, daily | phone the distributor if urgent; resend later |
| Webhook stopped | unsent jobs and invoices not ready both grow | email owner, daily | check the Vault values and function logs; resend and retry |
| `invoice-pdf` failing | "Preparing your invoice" stays | email owner, daily; distributors | Retry; redeploy the last good function |
| `get-receipt` failing | receipt will not open | admins | accept nothing on an unseen receipt; redeploy the last good function |
| `get-record-file` failing (Phase 5) | a business-records receipt will not open | admins | redeploy the last good function |
| Bank account not ready | "Ordering is paused"; admin warning | admins | admin enters the approved account, or the lead developer sets the lock |
| Upload fails | error beside the file; order unchanged | distributor | retry; nothing was submitted |
| Admin unreachable (Access) | Access error | admins | lead developer checks the Access policy; the portal is unaffected |

**Rotating a leaked key.** Make the new one, set it where the configuration table says (Supabase supplies its own server key to functions, so redeploy them), check with a test notification, a receipt and an invoice, then delete the old one. After a server key leak, also review recent history and the bank lock.

**Secrets:** only the `VITE_` values go in either app (public by design). Everything else in the table lives in function secrets or Vault. Local values, test passwords included, come from one git-ignored file, `.env.local`. The apps and tests load only that file, and refuse an address that is not on this computer; a `.env.production` file is never read.

**Config:** each app has a `wrangler.jsonc` that points at its build output and sends unknown paths to `index.html`, so links like `/orders/123` load the app:

```jsonc
{
  "name": "charis-portal",              // charis-admin for the admin app
  "compatibility_date": "2026-11-30",
  "workers_dev": false,
  "preview_urls": false,
  "assets": {
    "directory": "./dist",
    "not_found_handling": "single-page-application"
  }
}
```

### 11.2 Running costs

- Local development: free.
- Cloudflare DNS, hosting for all three sites, and Access for a small team: free. Cloudflare doesn't charge for requests to static files.
- **Supabase production on the Pro plan (from $25/month).** Free projects pause after a week of inactivity and have no automatic backups, and the PRD requires "verified backup and restoration" (§11). Pro includes daily database backups with 7-day retention; stored receipts and invoices are not in them (§8). With no cloud staging project, that's the only regular Supabase cost.
- Resend: free tier covers early volume; a verified sending domain (`foodsfromcharis.com`, DNS records added in Cloudflare) is required.
- Vercel: none once the website has moved.
- Phase 5 adds no service, vendor or job: its tables and the `records` bucket sit in the existing Supabase plan, watched with the rest.
- Phase 6 adds no fixed cost: the blog's tables and `blog-images` bucket sit in the existing Supabase plan, and the website Worker's script runs only for `/blog`, `/blog/*` and `/sitemap.xml`, well inside Cloudflare's free Workers plan at the expected traffic.

### 11.3 Moving the domain's DNS to Cloudflare

Launch step 1. Do it at a quiet time, at least several days before opening the portal. The domain stays registered with Squarespace; only the nameservers change, and the website stays on Vercel. **DNSSEC is on today** (checked 30 November 2026: a DS record exists; email is Google Workspace). Changing nameservers while it is on can make the website and email unreachable.

1. **Write down every record** in Squarespace DNS, with its value and TTL: website, email (MX, SPF/TXT, DKIM, DMARC), verification TXT records and anything else. Keep this copy until the rollback window closes.
2. **Add the domain to Cloudflare** (free plan), compare its imported list with step 1, and add anything missing. Set the website and mail records to "DNS only" (grey cloud).
3. **Turn DNSSEC off in Squarespace.** Do not change nameservers yet.
4. **Wait** until `dig +short DS foodsfromcharis.com` returns nothing from several public resolvers **and** the old DS record's TTL has fully passed since it disappeared.
5. **Switch nameservers** in Squarespace to the two Cloudflare gives you.
6. **Check**: Cloudflare shows the domain as Active, the website loads, and email works in both directions.
7. **Turn DNSSEC on in Cloudflare** after it has been Active for at least 48 hours, and add its DS record in Squarespace.

There must be one SPF record on any name. If Resend asks for one on a name that already has one, merge them.

**Undo, before step 7 and before anything else uses Cloudflare:** set the nameservers back to Squarespace's, whose old records are still there. **After step 7:** first remove the DS record at Squarespace and wait as in step 4. **After the portal, admin, Resend or the website use Cloudflare records:** copy what is needed into Squarespace first; the portal, admin and Access cannot run without Cloudflare DNS, so fix forward unless the domain itself is broken.

### 11.4 Moving the public website from Vercel to Cloudflare

**Decision (owner, 5 December 2026): the public website lives in this repo** ("yes bring it to charis platform", after asking for one repo "so that when we deploy we deploy everything at once") as `apps/website`, ported from `charis-foods/charis-website` to Vite and strict TypeScript with the same pages, routes, look, images and contact form, plus the Phase 2 Where To Buy page. Following that wish, Where To Buy goes live with this switch rather than from the old repo, and the owner chose (5 December 2026) to make the switch in the same launch window as the portal rather than later. The whole website builds and is tested locally (`npm run build`, `npm run dev:website`, `npm run test:website`) and in CI from this repo, with nothing depending on the live public site. Its scroll animations keep the original site's library, `aos` (2.3.4, with `@types/aos` 3.0.8), used by the website only. A screenshot comparison of all nine routes at 1440 px and 375 px against a build of the old site showed no pixel differences (5 December 2026). The old `charis-website` repo was archived (read-only) on 5 December 2026 and its Where To Buy pull request (#1) closed unmerged (owner: "move everything to platform. no point in managing two repos for the same thing"). Every website change is made in `apps/website` only. Until launch, Vercel keeps serving the old repo's last build at `foodsfromcharis.com`, unchanged; an urgent change to the live site before launch would mean un-archiving the old repo for that change, which the owner decides, copying it into `apps/website` too, and archiving the old repo again straight after. The contact form posts to Web3Forms, an outside service, so it works on any host. The Worker is created and checked on its `workers.dev` address before launch day; on launch day the domain moves once the portal checks pass.

1. **Add `apps/website/wrangler.jsonc`**, like the other two apps (Phase 6 adds `main`, the `ASSETS` binding, `run_worker_first` and `keep_vars` for the blog script, so the website's Worker is no longer assets only: the full file is in `docs/phase-6/ARCHITECTURE.md` §7.4):

   ```jsonc
   {
     "name": "charis-website",
     "compatibility_date": "2026-11-30",
     "assets": {
       "directory": "./dist",
       "not_found_handling": "single-page-application"
     }
   }
   ```

2. **Create a Cloudflare Worker `charis-website`** connected to this repo with Workers Builds, set up exactly like the other two (§11.1 "Releases after launch": it builds the `release` branch from the repository root with the build and deploy commands in the Workers Builds table), with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` set to the production project and its publishable key (`sb_publishable_…`; the build refuses any other kind). Before its first deploy, also set its runtime variables `SUPABASE_URL` (the production project address), `SUPABASE_PUBLISHABLE_KEY` and `SITE_URL` (`https://foodsfromcharis.com`) for the Phase 6 blog script (`docs/phase-6/ARCHITECTURE.md` §7.4); `keep_vars` keeps them through deploys. From then on every release deploys all three apps together.
3. **Test on its `workers.dev` address** (and run Phase 6's read-only Worker checks there, `docs/phase-6/ARCHITECTURE.md` §10.1 step 3), and compare each route with live `foodsfromcharis.com` at desktop and 375 px (screenshots kept with the release note): reload `/product/oats` directly and confirm its script and stylesheet come back as themselves with the right content types; every page, product pages, Where To Buy against production, the contact form (send a real test message), and a direct link to a deep page such as `/about` to check the page-refresh routing.
4. **Before the domain moves**, check that the old repo is still archived and its `main` is still at `8833272` (the commit the port started from). If it was un-archived for an urgent fix, copy that change into `apps/website` first, so nothing made on the live site in the meantime is lost, and archive the old repo again. Also check in the Vercel dashboard that the project still exists, still has `foodsfromcharis.com` attached and still shows its last production deployment, because the undo in step 6 depends on it.
5. **After the DNS move (§11.3)**, attach `foodsfromcharis.com` and `www.foodsfromcharis.com` as Custom Domains on the Worker. Cloudflare refuses a Custom Domain where a CNAME exists, and `www` is a CNAME to Vercel today, so first write down every Vercel record (the bare domain's A/AAAA and `www`'s CNAME), then delete them and attach straight away. Add a Cloudflare redirect rule (301, keeping path and query) to make `www` redirect to the bare domain, or the other way round, to match what the site does today (check before the move).
6. **Check** the live site on desktop and phone, deep links, the links into the portal, and that the contact form still delivers. **Undo:** remove the Custom Domains and put the recorded Vercel records back. Keep the Vercel project working for at least 14 days.
7. **After 14 days without a problem,** remove the domain from the Vercel project and cancel or downgrade the Vercel plan. (The `charis-website` repo was already archived on 5 December 2026, with its pull request #1 closed unmerged.)

Steps 1 to 4 do not affect the live site. In step 3, the contact form test also confirms Web3Forms accepts messages from the new address.

---

## 12. Testing strategy

All tests run locally against the Supabase CLI stack. The one exception is the manual hosted proof in §13: a disposable project, made-up identities, its own script that no test runner includes, the result recorded and the project deleted. Every Node, Playwright and pgTAP runner exits before its first call unless the Supabase address and database host are localhost or 127.0.0.1. Every check is **planned** until it has been run and its result recorded.

| Layer | Tool | What it proves |
|---|---|---|
| Database | pgTAP (`supabase/tests`) | The rules that protect money and data, below |
| Concurrency | Node test with separate database connections | Real parallel calls, below |
| Auth integration | Node tests against the local Supabase Auth service | Everything marked (Auth) below: real sign-up, links, passwords, second factor, bans, tokens |
| Journeys | Playwright, explicitly headless | **Portal** at 375 px and desktop: register → pending (no prices) → approved → order → invoice PDF → pay instructions → upload → flagged → resubmit → delivery date; declined; closed; password reset (valid, expired, reused link); cart kept across sign-ins; copy buttons; a signed-out order link returns to the order after sign-in. **Admin**: each sign-in state in §5.4, including a stack with no admins, lost device and returning admin; approve; accept; flag; reopen; reconcile; cancel; close as refunded; reopen; revised invoice; schedule; reschedule; complete; corrections; resend, including a sent email; confirm fields start empty; double-click Accept shows "Already confirmed". **Interrupted (375 px):** double-click Place order and Submit; connection lost between two uploads, then resume; the reply to `place_order` and to `submit_payment` lost after commit, then a refresh: the result is found and shown, with one order or submission; the same when the call never arrived, where nothing is sent until a new press; a failed call never shows success; other entries kept after an error. **Full journey** (PRD §13) across both apps, which also asserts that the PDF becomes ready with no Retry and that each event's email job reaches `sent` in `log` mode through the real trigger. **Phase 2:** the admin Outlets journeys, and the public website's pages and Where To Buy journeys in `tests/e2e/website/` against `apps/website` (`npm run test:website`; in CI the `website-desktop` and `website-phone` browser jobs). **Phase 3:** the admin Supermarkets and portal My supermarkets journeys and the PRD §13 full cycle (`docs/phase-3/ARCHITECTURE.md` §12) |
| Edge Functions | Node tests | Every wrong caller refused; missing configuration; `send` mode against a local stand-in for Resend returning 200, 4xx, 5xx and a timeout, checking job status and idempotency key; every template rendered; `invoice-pdf` called twice at once, after a lost reply, and with the PDF text compared to the snapshot; the recovery steps in §8 on a clean stack |
| Helpers | Vitest, run under three time zones | Typed naira to kobo (commas, ₦, spaces, 1.15, 19.99, 0.07, large values, three decimals refused); money formatting; Lagos dates; status labels. The date screens are also run in Playwright with a browser time zone whose date differs from Lagos, checking the earliest date, the choices offered and overdue |
| Accessibility | Playwright and manual | Labels, keyboard, visible focus, no overflow at 375 px; PDF opens and shares on iPhone and Android |
| Design | Manual review | Charis compares screens with the mockups (DES-05, DES-10) |

**Isolation.** Tests that change global state (admins, bank lock, Vault, settings) run one at a time, each after `supabase db reset`. Parallel journeys register their own distributors and assert only their own rows, never global counts. Global-state tests run in their own phase, with no journey beside them.

**Test seams, none of which weaken production:** pgTAP replaces `private.clock_now()` inside a transaction that is rolled back; the migration contains only the `clock_timestamp()` version and a test checks it. Seeded local admins (local only; §11.1 step 3) have a known TOTP secret and Playwright generates codes. Local `config.toml` shortens link expiry for one test.

A table in `tests/README.md` maps every PRD acceptance criterion to a check here or a named manual step; stage 6 is not done while one is unmapped.

**Database checks, each pass or fail:**

- **Access:** every table, view, RPC and bucket × signed out, no profile, pending, approved, declined, closed (with an unexpired token), another distributor, admin, and admin **without** `aal2`. Includes prices and account details for each, admin-only columns, changing status or dealer reference, and changing audit rows (AC-01.6, AC-01.7, AC-06.10, AC-07.2, DASH-05).
- **Queue counts:** one reset, seeded orders in every status and category, exact `admin_queue_counts` and oldest ages (DASH-01).
- **Distributor status:** approve, decline, close and reopen × every status × current and stale version; only §5.1's changes succeed; empty message refused where required.
- **One role per login:** an admin cannot register, a distributor's email cannot be enrolled, and an admin signing in to the portal is told and signed out.
- **Grants:** actual privileges equal the list; owner-only functions and the bank lock refuse every API role, `service_role` included.
- **Registration (Auth):** existing verified and unverified email; a stranger signs up first with a password, then the owner verifies (that password must fail, and no profile exists); the same followed by Google; saved details never shown for another email; email change before and after both links; password change by direct Auth call without the current one and from an old session.
- **Admins (Auth):** `open_admin_enrolment` makes an old password, session, factor and unexpired `aal2` token useless, before and after `activate_admin`; the same for closing and reopening a distributor; an owner notice for each owner-only call; a factor from before it, a Google identity linked before it and an unused sign-in code held across it do not get in; last admin kept; banned and returning.
- **Bank lock:** missing required text; wrong length; admin sets a different account (refused and recorded), then the same with other spacing and case; lock changed first, then setting; each state hides or shows account, order and invoice as §5.5 says; revised invoice; old version not downloadable by the distributor.
- **Status:** every order function × every status. Only §6.2 and the statuses stated in §7 succeed; every refusal leaves order, events and jobs unchanged (AC-07.4, AC-08.2, AC-09.1).
- **Catalogue and checkout:** disabled variant in a cart; quantity below, at and above minimum and increment; restrictions by city and state; equal-total swap; offsetting price changes; address change with the same charge; zone city row, state row, both, none, disabled and null; unknown location; each blocking code (AC-02.3–02.5, AC-03.4–03.7, AC-04.6).
- **Immutable:** product, price, profile, settings and bank changes leave issued items, amounts, invoices and PDFs unchanged (AC-01.5, AC-02.6).
- **Repeats:** same key after the cart is cleared; same key with different content; submission replay after the status changed (AC-03.8, AC-05.7).
- **Files:** 0, 1, 3 and 4 files; duplicate path; another folder; missing; wrong type; exactly 10 MB and one byte over; overwrite and delete; receipt and invoice addresses without a session and with another distributor's (AC-05.2, AC-05.9).
- **Payments:** exact, one kobo under and one over, each with every answer to the question; two credits; a late balance from each status; go ahead without the balance (and scheduling refused before it); overpayment, then a refund, then more than is left refused; the balance after each step; one transfer on two invoices without and with acknowledgement; parts within and above the whole credit; changed case, spaces and punctuation; same reference twice; no reference; a similar unreferenced credit with and without the acknowledgement; credit date tomorrow in Lagos and 30 days back (the clock still starts now); `bank_checked` false; a new receipt since the screen loaded; `confirmed_at` cannot change; correct (clock kept); void, then use the credit on the right order; void refused after delivery (AC-06.2–06.14, AC-07.1–07.10).
- **Closing:** cancel from each allowed status; a receipt, then a second, for a cancelled order (it stays cancelled, download, wording and totals unchanged, shown in the queue, marked seen); refund from each allowed status, more than was received refused, closing as refunded final; reopen with and without a receipt, refused for a refunded order; the closing email after reopening; totals move.
- **Invoices and payments:** a new invoice for less and for more (total exactly what was received, reason required, old version replaced and not downloadable by the distributor, PDF says Paid with no account); revised account while a balance is pending; only the pending amount copyable; schedule, void (clock and dates cleared), record again (new clock and earliest date), schedule again; the old message gone after a cancellation.
- **Amounts:** each check in §6.1 refused and changing nothing: negative, zero, over the limit, parts above the whole.
- **Cart writes:** another distributor's cart; quantity 0, -1, fractional and over the limit; inactive variant.
- **Report fields:** each rule in §4.5.
- **Wording (Playwright):** every row of §4.1 on every screen that shows it, from one table of row, screen and exact text; the sign-in message for a wrong password, unknown email and closed account is identical.
- **Required text:** every function in §7 that requires a text, amount or category refuses it empty, and changes nothing.
- **Versions:** every admin order function with the current version, a stale one, and its own call repeated.
- **Settings:** lead time 6 refused and 7 accepted; a variant without each required field; emptied seller details or recipients; every table in §6.1 appears in §5.3.
- **Search:** by dealer reference, invoice and order number, business and payer; each filter (AC-06.1, DASH-02).
- **Monthly totals, worked example:** order of ₦100,000 placed 30 November; new invoice ₦90,000 on 1 December; confirmed 1 December; refunded ₦90,000 on 2 December. November: placed 0, cancelled 90,000. December: confirmed 90,000, refunded 90,000. Past months follow the order's present state, by design, and the screen says so.
- **Confirmation step (Playwright):** every action listed in §4.2 shows it.
- **Catalogue labels and waiting time:** ordering unit on product, cart and invoice; highlight at 24 hours exactly and one second later.
- **Recovery:** a replacement order reported with the earlier payment date; a bucket made public makes `check:auth` fail; bank lock set wrong and back, then "Tell distributors they can pay".
- **Closing and reopening (Auth):** afterwards the old password, sessions, refresh token, recovery link, unused sign-in code, linked Google account and second factor do not get in; with the email changed in between, "Forgot password" works for the new address and not the old.
- **Terms:** a retired or unknown version refused, the previous one accepted until retired; an internal event never in `my_order_events`.
- **Dates:** 23:59:59 and 00:00 Lagos, including a month end; the day before and the earliest date; a past date; delivered before the order was placed (refused), before the earliest date, today and tomorrow; lead time changed after confirmation; overdue (AC-08.1–08.8, AC-09.2–09.3).
- **Completed orders:** gone from delivery queues, still searchable, invoice and receipts still open (AC-09.5, AC-09.6).
- **Email:** each Vault value missing leaves the event saved and the job pending; the §9 rule for each template: a newer email replaces an unsent one; an order change with no new email (a corrected credit, a refund) stops the old one and takes it out of the unsent list; after a cancellation or a refund only the closing email can be sent; a sent email stays in the history unchanged and cannot be resent; a corrected recipient; resend twice gives one replacement (NOT-01–03).
- **Totals:** DASH-06 across a Lagos month boundary, after a void, a cancellation and a reopening.

- **Phase 5:** access, every refusal, repeats, locks, figures, lists and files in pgTAP (`supabase/tests/business_records*.test.sql`), races in `tests/auth/business_records_concurrency`, and the `records` bucket in `tests/auth/business_records_storage`, as listed in `docs/phase-5/ARCHITECTURE.md` §10.
- **Phase 3:** access, money, boundaries, the order cycle, payments, distributors, payouts, the statement, emails and profile checks listed in `docs/phase-3/ARCHITECTURE.md` §12; exact counts and oldest ages for `admin_sm_queue_counts`, like the Phase 1 queue-count check, are not yet tested (a follow-up; today only staff-only access to it is). The other follow-up tests are listed there too.
- **Phase 4:** the rules, grants, unanswered-question bounds, matching examples and journeys listed in `docs/phase-4/ARCHITECTURE.md` §8.
- **Phase 6:** the blog rules, status moves, access matrix, bucket, shared marks fixture, Worker and journeys listed in `docs/phase-6/ARCHITECTURE.md` §11, including the headless `wrangler dev` release gate for the website Worker.

**Concurrency checks** (Phase 2 adds `tests/auth/outlets_concurrency`: towns, types, saves, links and closing against publishing): `place_order` (same and different keys), `submit_payment`, `submit_payment` against `cancel_order`, `record_payment` on one order, one reference on two orders, two unreferenced credits on two orders, one of each, a stale record after a void, `reschedule_delivery`, `complete_order`, bank lock against `place_order` and against each invoice function, `reopen_order` against `submit_payment`, `record_refund` against `schedule_delivery` and `complete_order`, `void_payment` against `schedule_delivery`, each invoice function against `record_payment`, approve against decline, `register_distributor` twice, `place_order` against `close_distributor`, `record_payment` against `remove_admin`, one unreferenced credit used in part on two orders, two resends, two removals of the last admins. **Proof:** connection A runs the call and holds its transaction; B must wait; A commits; B must get the stated refusal or original result. Each is then repeated 20 times in parallel as a soak test.

---

## 13. Build order

Each stage delivers the portal and admin screens that go with it, so the stage can be tested end to end.

| Stage | Database and functions | Portal | Admin | PRD |
|---|---|---|---|---|
| 1. Foundation | Local Supabase stack, grants, `distributors` and its reviews/events, `admins` with `aal2` helper and owner-only functions, `locations`, `settings` (row and recipients), `settings_history`, `terms_versions`, owner notices, password-clearing trigger, account functions, `notification_jobs`, `admin_notifications`, webhook, `send-notifications`, seed | Monorepo, shared styles, header/footer, sign-in (email; Google once the OAuth client exists), register, complete profile, pending and declined screens, terms, profile, password reset | Sign-in with second factor, layout, applications, distributors with login email change, admins, notifications and resend | FR-01, §9 |
| 2. Catalogue and settings | products, variants, prices, restrictions, zones, remaining settings, bank lock | Product catalogue, with and without prices | Settings screens, bank account, change history | FR-02, §10 |
| 3. Cart, checkout and invoice | PDF sample first; carts, `quote_cart`, `place_order`, orders, invoices, `invoice-pdf`, `my_payment_instructions`, `issue_revised_invoice`, `notify_can_pay`, `cancel_order` and `reopen_order` (awaiting payment), order events, staff notes, customer views | Cart, checkout review, dashboard, orders, invoice and PDF | Order search, detail and timeline, cancel, revised invoice, placed and cancelled totals | FR-03, FR-04 |
| 4. Payments | receipts bucket, `get-receipt`, submissions, reviews, confirmations and their functions (void before delivery exists); reopening with receipts; `record_refund` (before scheduling exists) | "I have paid", payment status, resubmit | Queues, review, reconcile, correct, void, confirmed total | FR-05–07, DASH-06 |
| 5. Delivery | schedules, completions and their functions; the delivery parts of void and refund closing; overdue | Delivery date on dashboard and order | Schedule, reschedule, complete, reopen, delivery queues | FR-08, FR-09, §8 |
| 6. Hardening (local) | all §12 checks recorded | mobile and accessibility pass; production build checked with `wrangler dev` | phone pass for queues and review | §11, §13 |
| 7. Launch | §11.1 | deploy | deploy, Cloudflare Access | §11.1 |
| 8. Phase 2, Where To Buy | outlet tables, the two public search functions, staff outlet functions, the 11 shops as drafts (**built**) | website `/where` page in `apps/website` (**built**, released with §11.4) | Outlets section (**built**) | `docs/phase-2/ARCHITECTURE.md` §8 |
| 9. Phase 3, supermarket orders and distributor earnings | `sm_*` and payout tables, money functions, six distributor emails, `invoice-pdf` supermarket kind (**built**) | My supermarkets, Payouts, payout account (**built**) | Supermarkets section, distributor Supermarkets tab, home tiles (**built**) | `docs/phase-3/ARCHITECTURE.md` §13 |
| 10. Phase 4, For distributors, For supermarkets and Ask Charis | `website_answers`, its history, `unanswered_questions`, two `anon` and five admin functions, the 12 starting answers | `/distributors`, `/supermarkets`, header and footer links (website and portal), Ask Charis in `apps/website` | Website answers section | `docs/phase-4/ARCHITECTURE.md` §8 |
| 11. Phase 5, business records | the `br_*` tables, functions and reports, the private `records` bucket (database built in PR #54) | none | Business records (`/records/*`) and `get-record-file` (screens PR) | `docs/phase-5/ARCHITECTURE.md` §11 |
| 12. Phase 6, the Charis Blog | `blog_*` tables and history, staff and public functions, the public `blog-images` bucket (PR 1) | the website `/blog` pages, footer Blog behind the blog switch (website and portal) (PR 3), and the website Worker script (PR 4) | Blog section and My blog profile (PR 2) | `docs/phase-6/ARCHITECTURE.md` §2, §10 |

Within stage 1, staff sign-in was built in two parts, basic first; the second factor and the lead developer's functions followed, before the hosted proof below (§5.4).

The trigger and functions that write to the `auth` schema are proved first, in stage 1, on the local stack and on a throwaway hosted project with no real data. `check:auth` and the whole chain from an invoice row through the webhook, Vault and `invoice-pdf` (₦ and Nunito included) to a ready PDF, and `get-receipt`, are proved there too, with made-up data. The full chain is run again there at the end of stage 4.

**Tried locally before building, 30 November 2026** (throwaway code and data, since removed; Supabase CLI 3.1.0, Auth v2.197.0, Postgres 17): the `postgres` role can create the `auth.users` trigger and change the `auth` rows §5.1 needs; the trigger, session check, sign-in clearing, ban, second-factor removal and the email change (new address, same address, Google-only login) work; a held sign-in code does survive a ban, and clearing stops it; `aal2` appears only after the code; current password is enforced; receipts can be inserted only in the own folder, and SQL deletion of files is refused; Vault works, and a missing or bad webhook address does not fail the transaction; deleting the Auth user leaves the business row. Each protection was also removed in turn to see the check fail; the exception is clearing the token columns, which is kept although deleting `one_time_tokens` was enough. **Not tried:** hosted Supabase, Edge Functions and the PDF, Google itself, concurrency. Not launch evidence; stage 1 repeats it as permanent tests.

---

## 14. Decisions

Phase 2 (Where To Buy) decisions of 3 and 4 December 2026 are in `docs/phase-2/ARCHITECTURE.md` §10 and `docs/phase-2/PRD.md` §11. Phase 3 (supermarket orders and distributor earnings) decisions of 4 and 5 December 2026 are in `docs/phase-3/ARCHITECTURE.md` §15 and `docs/phase-3/PRD.md` §11. Phase 5 (business records) decisions of 6 December 2026 are in `docs/phase-5/ARCHITECTURE.md` §13 and `docs/phase-5/PRD.md` §11. Phase 6 (the Charis Blog) decisions of 6 December 2026 (D1 to D7, including the owner's yes to the website Worker script) and the builder's choices are in `docs/phase-6/ARCHITECTURE.md` §12 and `docs/phase-6/PRD.md` §11.

The public website moved into this repo as `apps/website` (owner, 5 December 2026), so its Where To Buy tests run in CI with every other browser test and it is released from here as a third Cloudflare Worker (§11.4).

**Decided by the project owner, 30 November 2026:**

| Decision | Where |
|---|---|
| Four payment situations: no payment found, wrong receipt, short payment, other | §4.1, §6.1 |
| Actions with lasting effect are confirmed first | §4.2 |
| Withdrawing an accepted payment clears the clock; a later acceptance starts a new one | §7 |
| Issued invoice PDFs keep the buyer's details after a data removal | §7 |
| An order that needs another address is settled by Charis by phone with a staff note; the issued invoice does not change | §4.2 |
| Emails never contain account details; they link to the portal | §9 |
| A mistake in a recorded refund is put right in a staff note | §6.2 |
| The first real order is watched; no test order is created in production | §11.1 |
| Distributors are approved before ordering; Google as well as email sign-up | §5.1 |
| Prices are hidden until approval; declined applicants see only the reason | §5.1, §5.3 |
| Closing an account stops sign-in; it can be reopened | §5.1 |
| One staff role, admin; no split | §5.2 |
| The lead developer adds and recovers admins; no invite feature | §5.4 |
| Basic staff sign-in (email and password) was built first; the second factor and the rest of staff access followed, before anything is hosted (1 and 2 December 2026) | §5.4, §13 |
| Staff access needs the code recorded at activation; another code, or none, gives nothing (2 December 2026) | §5.4 |
| Distributor emails: only the latest email per order can be sent, while the order is unchanged; sent emails are a read-only history (3 December 2026) | §9 |
| Correcting a payment while the order needs attention requires a new message to the distributor, which replaces the old one and is emailed (3 December 2026) | §6.2, §7 |
| A correction that covers the invoice sends the order back to under review; the admin then decides on the money already recorded, and the clock starts only then (3 December 2026) | §7, §7.4 |
| The bank account is locked in the database by the lead developer; admins can only match it | §5.5 |
| Revised invoices are issued by hand, per order | §5.5 |
| A stored PDF invoice exists before a distributor can pay | §4.6 |
| Narration carries dealer reference and invoice number | §4.6 |
| Admins decide wrong amounts and shared transfers; the app records it. For less or more they choose a new invoice, waiting for the balance, or a refund due | §7.4 |
| A bank reference is required, unless an admin reconciles by hand | §7.4 |
| Corrections to payments and deliveries by any admin, with a reason | §6.2, §7 |
| Admins may close an unpaid order; with a receipt, only after flagging it with nothing received | §6.2 |
| Every order shows what was received and who owes what. A short order goes to delivery only if staff deliberately go ahead; an overpaid one may go ahead | §6.2, §7.4 |
| Refunds are made by hand first, then recorded with the amount; closing as refunded is final | §6.2 |
| For a closed or refunded order only its closing email, the newest, can be sent or resent | §9 |
| A lost login email is changed by hand after phoning the number on file | §5.1 |
| A closed account and a wrong password show the same message | §4.1 |
| Personal data is removed by hand on request, from a checklist; order and payment records stay | §7 |
| An account closed before a receipt arrived is reopened briefly to receive it | §5.1 |
| The lead developer and project owner are one person; nobody else receives notices or is a backup yet; the remaining risk is accepted | §5.4, §11.1 |
| Admin is a separate app; Cloudflare hosting, DNS and Access | §2, §5.4 |
| One "Reopen" for a cancelled order | §6.2 |
| A distributor cannot download the invoice of a closed order, or of an unpaid one showing an account no longer in use | §4.6 |
| No VAT, tax or discounts in this release | §6.1 |
| Delivery may be recorded before the earliest date | §7.1 |
| No invoice expiry and no stock reservation | §6.2 |

**Decided under the project owner's delegation, 30 November 2026** ("you can make a decision on this"). The owner can change any of them:

| Decision | Where |
|---|---|
| Every admin needs a second code (authenticator app) at sign-in | §5.4 |
| A login is an admin or a distributor, never both | §5.2 |
| The email is verified before the profile and password are accepted | §5.1 |
| A receipt for a cancelled order is kept and shown; the order stays cancelled until an admin reopens it | §6.2 |
| Receipts: PDF, JPG or PNG, up to three files, 10 MB each. iPhone HEIC photos are refused with a message | §4.5 |
| An issued order is never edited; it is closed and a new one placed (PRD §4.2) | §6 |
| Backups are Supabase's own; no backup system of our own, and stored files are not copied elsewhere: a lost receipt cannot be recovered (confirmed by the owner, 30 November 2026) | §8 |
| The website moves to Cloudflare later, separately (replaced on 5 December 2026: same launch window as the portal) | §11.4 |
| The status tints in DESIGN.md are approved extensions (DES-03) | DESIGN.md |
| Lead time is 7 **calendar** days; an admin can raise it, never below 7 | §7.1 |
| "Ready for delivery" means "Payment confirmed and delivery date set". It does not say goods are packed or dispatched | status labels |
| Products are sold by the carton by default. Minimum and step are whole numbers, set per variant by an admin | §6.1 |
| Prices are per ordering unit, entered by an admin. A variant without one cannot be sold | §6.1 |
| Delivery is one flat charge per order, set per state, with an optional city charge that replaces it. A place without a charge cannot be ordered to | §7.3 |
| Yoghurt is not sold in the portal in this release | catalogue |
| Terms and privacy notice are `docs/TERMS.md`, version `2026-12-06`: the phone, email and refund rules come from the website and the PRD; the retention wording was written at the owner's request ("do that yourself", 6 December 2026); a lawyer's check is still advised before launch | §5.1 |

**Decided by the project owner, 3 December 2026:**

| Decision | Where |
|---|---|
| Later distributor emails restate the current position, so whichever email arrives is right (Restate) | §9 |
| A failed or unknown email replaced by a newer one leaves the staff unsent list and count (Drop it) | §9 |
| A payment correction on a confirmed order sends no distributor email; the portal shows the new position (Portal only) | §9 |

**Decided by the project owner, 4 December 2026:**

| Decision | Where |
|---|---|
| A sent email is never resent; after a bounce staff contact the distributor (Never) | §9 Resend |
| Order, distributor and All emails lists show sent emails only, with no Resend; Resend is only in Unsent emails | §9 History, Admin view |
| A failed email whose order has moved on with no newer email leaves the unsent list and count (Drop it) | §9 Admin view |
| No email for a new order's first invoice, "we received your receipt", or "new invoice, nothing more to pay"; the distributor sees these on the site | §9 Which emails |

**Decided by the project owner, 5 December 2026:**

| Decision | Where |
|---|---|
| The Contact page's Location item is replaced by "Become a distributor" (a link to the portal's register page), and the page gains a stockist enquiry for shops and supermarkets, sent through Web3Forms like the contact form ("remove location from contact us… Replace with become a distributor" and "a form for them to fill.. Do you have a shop, do you have a supermarket, etc contact us for distribution"). The contact form and the stockist enquiry then became one form with a switch that keeps what was typed in each ("we should not have two forms on the contact us.. it should be one form for general and supermarkets.. maybe you can switch it. on the same form so it has different forms when you switch it.."). Finally the "Become a distributor" item was taken off the top row, leaving Phone and Email, and the switch has three choices: General and Supermarket each load their form, and Distributor is a link to the portal's register page that loads no form ("this can be better we have a button under become a distributor it is not aligned with the others.. bad design..we need a better way.. maybe we take it off from here and leave phone and email and in the contact form where we hve general  supermarket, distributor.. each load a different form.. distributor does not load it just takes you to the distributot page"); the owner approved recording it here | §2 |
| Phase 3 follow-ups (owner, 5 December 2026): a payout email names the method used (bank transfer, cash or cheque) and shows the last four digits of the account only for a bank transfer, in the recorded, corrected and voided emails | `docs/phase-3/ARCHITECTURE.md` §11, §15 |
| Phase 3 follow-ups (owner, 5 December 2026): a payout account the distributor is typing survives a password reset, never kept on the server before Save, and cleared once saved or abandoned | `docs/phase-3/ARCHITECTURE.md` §6.5, §15 |
| Phase 3 follow-ups (owner, 5 December 2026): staff void a whole payout with a reason; it stays listed as voided with its reason for staff and the distributor, its shares become due again, and a closed or unlinked distributor's shares stay forfeited | `docs/phase-3/ARCHITECTURE.md` §6.5, §15 |
| Phase 3 follow-ups (owner, 5 December 2026): a payout correction that would leave no share is refused on screen and in the database, pointing staff to Void | `docs/phase-3/ARCHITECTURE.md` §6.5, §15 |
| Phase 3 follow-ups (owner, 5 December 2026): closing or unlinking a distributor, or writing an order off, sends no email about forfeited shares | `docs/phase-3/ARCHITECTURE.md` §11, §15 |
| Phase 3 follow-ups (owner, 5 December 2026): a held return adjustment can be marked "Settled by hand" by staff with a note; it is then no longer owed | `docs/phase-3/ARCHITECTURE.md` §5, §6.5, §15 |

**Decided by the project owner, 6 December 2026** (answering the review of PR #39):

| Decision | Where |
|---|---|
| Void needs a reason and the tick "{distributor name} did not receive this money". This covers money that never went out, and money that went to someone else. In both cases their shares become due again. If the money went to someone else, staff recover it outside the app. Money the distributor did receive cannot be voided (the round 2 answer, which replaces the round 1 wording; revised below, 6 December 2026: money the distributor did receive is now voided with "got this money") | `docs/phase-3/ARCHITECTURE.md` §6.5, §15 |
| (Revised below, 6 December 2026: settlements can now be undone.) "Settled by hand" cannot be undone. An order with a settlement can never be made owed again: voiding or correcting a payout that covers it, and voiding one of its returns, are refused, with a plain message beside the action | `docs/phase-3/ARCHITECTURE.md` §6.5, §15 |
| A payout account the distributor is typing is saved as they type, on that device, for at most 1 hour from when typing started, and cleared on Save, Go back and sign-out | `docs/phase-3/ARCHITECTURE.md` §6.5, §15 |
| The payout voided email is neutral: "Charis withdrew the payout of ₦X {method}, dated {date}. See Payouts in your account for the reason." | `docs/phase-3/ARCHITECTURE.md` §11, §15 |
| Where To Buy shows no shop contact details: the public search no longer returns a shop's phone, WhatsApp, email or website, and the card shows only the name, type, address, products and Get directions. Staff keep the details in the admin, marked staff only (owner, 6 December 2026: "in Where To Buy page we should not put the phone numbers of the supermarkets.. I don't think they would want there numbers out", then "All contact details"; the owner approved updating the docs) | `docs/phase-2/PRD.md` §5.5 and FR-21, `docs/phase-2/DESIGN.md` §2.5 and §3.2, `docs/phase-2/ARCHITECTURE.md` §3.1 and §4 |

**Decided by the project owner, 6 December 2026** (payout records: "make sure no time the records show to the distributor we owe them when we dont.. we need to be able to edit records when we need to."). These revise the Void tick and "cannot be undone" rows above.

| Decision | Where |
|---|---|
| Void, then choose. Voiding a payout record needs a reason, and staff choose what happens to its shares: "{name} did not get this money": the shares become due again; or "{name} got this money; the record was wrong": the payout record is removed, and its shares stay settled, so the distributor never sees them as owed. This choice replaces the single tick | `docs/phase-3/ARCHITECTURE.md` §6.5, §15 |
| Settled outside the site, with undo. Staff can mark any share "Settled outside the site" with a note (a due share or a held negative adjustment, the earlier "Settled by hand"). A settled share never shows as "Due to you", and it drops out of payouts and the admin due tiles. Staff can undo any settlement with a reason, which removes the lock settlements put on voiding or correcting a payout and voiding a return. Every change is kept in the history, and settlement rows are never deleted | `docs/phase-3/ARCHITECTURE.md` §4.3, §5, §6.5, §7, §15 |

**Decided by the project owner, 6 December 2026** (Phase 4: "make this phase 4 and create the prd and design and mockups", then "Accept all suggestions" and "we need to start building"):

| Decision | Where |
|---|---|
| Phase 4 adds a For distributors page (`/distributors`), a For supermarkets page (`/supermarkets`) and Ask Charis, a free question box on every website page whose answers staff keep in the database; no AI service, no running cost; never prices, shop contact details or private data | `docs/phase-4/PRD.md`, `docs/phase-4/ARCHITECTURE.md` |
| Every Proposed answer in the Phase 4 PRD §12 is accepted, as answered again after the review: distributors earn on a supermarket only after Charis links the branch; anyone can be a distributor, once Charis approves them, as long as they order and pay or introduce a supermarket; the Supermarkets page says "we agree payment terms"; unanswered questions kept 90 days, with a notice to visitors in the box. Then: lead time stays at least 7 days (owner, 6 December 2026, "Keep 7 days", keeping the rule decided 30 November); the header menu and the footer's Company column gain Distributors and Supermarkets, with no sign-in link in the menu ("it should be distributor and supermarkets there thats it"); the For distributors questions are live from the answers ("Live from answers"); the 12 starting answers are loaded now and checked by the owner before launch; the new styles are approved; later the same day: Who can apply gains the approval step ("Add the approval step"); every Become a distributor inside Ask Charis goes to the For distributors page, except on that page, where it goes to the register page (the team's addition, to avoid a link to the same page, then confirmed by the owner: "Yes, sign-up on that page"); the price answer adds a supermarket line and the Contact us about stocking Charis button ("Add a supermarket line"); website answers refuse prices but allow quantities ("No: block prices, allow quantities"); a scripted flood of unanswered questions is accepted ("Accept it"); with seven menu items the phone menu shows below 1025px ("Phone menu below 1025px"), and the full menu is measured in PR 1 with the owner choosing from screenshots if it doesn't fit ("Measure first, then ask", later superseded by the team's fallback: the phone menu up to the narrowest width that fits, screenshots on PR 1); the portal's top strip keeps today's links ("Leave them out"); registering is free, and a distributor who buys and resells becomes active after the first paid order, while one who only introduces supermarkets earns once approved ("free to register but you only get activated after you make and pay for an order", then "Only for buy-and-resell"; wording only, no new status); in website answers a number of 100 or more followed by per or each is a price ("Block only 100 or more"); the 90-day line stays as worded (the team later added "clearly" and "about"), with old texts deleted at the next question or staff visit ("Keep wording, accept"); earnings are only on new orders taken after a branch is linked; later, under the owner's "keep going on until it merges.. answer all your own questions", the team chose the remaining points, listed as the team's in `docs/phase-4/PRD.md` §11 | `docs/phase-4/PRD.md` §11, §12 |
| Website look: new pages are built from the site's own components on Home, Our Products and About Us, responsive, with generous space between blocks; only pictures, buttons and design-like text animate, never plain text | `docs/phase-4/DESIGN.md` §1, §2.1a |
| Phase 4 is built in three pull requests (pages; answers and admin; Ask Charis), each merged when the five-reviewer review agrees and CI is green | `docs/phase-4/ARCHITECTURE.md` §8 |

**Facts only Charis can supply before launch** (no figure is assumed anywhere): the actual prices, minimums and steps; the delivery charges and which places are covered; the legal name, RC number and registered address (the phone, email, refund policy and how long personal data is kept are in `docs/TERMS.md`, owner, 6 December 2026, and a lawyer should check those terms before distributors register); the bank account; the names in the §11.1 gates; and Charis's approval of the terms text, the three Phase 4 answer texts (how long approval takes, a billing answer and a returns answer, or the owner confirms launching without them, `docs/phase-4/ARCHITECTURE.md` §9); and the distributor terms, including the supermarket earnings rules (when earnings are due, and that unpaid earnings are lost if a branch is unlinked or an account closed, Phase 3 §6.6), added before any distributor is invited (`docs/phase-4/ARCHITECTURE.md` §9).
