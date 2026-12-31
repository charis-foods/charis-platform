# Charis Platform — Architecture

**Status:** Draft v57, 13 December 2026 (v57: Phase 7, Help in the admin and the portal (shown as Ask Charis), added as Part H for the owner's review, from the owner's request and answers of 13 December 2026. v56: a supermarket is an outlet: billing is set on the outlet page through `save_outlet_billing` and `stop_outlet_billing`, owner 12 December 2026; v55: PR #78 fixes and the owner's answers of 10 December 2026, recorded in §B13 "Local usability and blog fixes", §S11, §11.1 step 4, §B10.2 and §B12 D1. v54: Phase 6, the Charis Blog at `foodsfromcharis.com/blog`, added with the owner's approval of 6 December 2026 (D1 to D7): §1.1, §2, §5.3, §7, §8, §11, §12, §13 and §14 point to Part B (Blog); the website Worker gains a small script for `/blog`, the sitemap and RSS; v53: the supermarket's documents, owner, 6 December 2026: `settings.charis_tin`, `update_settings` keeping it when a screen does not send it, and the supermarket receipt made on request by `invoice-pdf`, §5.3 storage note, §6, §7; v52: the distributor terms filled in, version `2026-12-06`, with no "draft" in their wording, so the terms row in §14, the facts Charis must supply and the Terms mockup change (owner, 6 December 2026, "do that yourself" and "dont use draft"); v51: Phase 4's `record_unanswered` is for signed-out callers only; the production smoke check writes nothing; v50: Phase 4's privacy line wording credited to the owner with the team's "clearly"; v49: Phase 4's `admin_unanswered_questions()` deletes old rows when staff open the list. v48: Phase 4's Questions with no answer read through `admin_unanswered_questions()`; v47: the Phase 4 earnings terms join Charis's approval of the terms text before invites; the team's Phase 4 choices noted in §14; v46: the Ask Charis visitor privacy record lives in §F9, not in `docs/TERMS.md`; the Phase 4 access row names its views; v45: "active after the first paid order" applies only to distributors who buy and resell (owner, "Only for buy-and-resell"); the portal footer's new links switch on at launch step 9; v44: the owner's answers after the tenth review round in §14; the portal's top strip keeps today's links; launch step 9 has the adviser confirm the Ask Charis privacy line; v43: the website's phone menu shows below 1025px once it has seven items (owner, 6 December 2026, "Phone menu below 1025px"); v42: the owner's answers after the eighth review round in §14; Ask Charis visitors in the privacy notice (`docs/TERMS.md`, adviser to confirm); v41: the For distributors exception to Ask Charis's Become a distributor marked as the team's (to avoid a self-link); DESIGN §4's menu is pointed at Phase 4; v40: the portal header keeps its own signed-out buttons; Phase 4 adds no fixed cost; v39: the owner's later Phase 4 answers in §14 (approval step, Ask Charis's Become a distributor, the 90-day wording); the portal's own sign-in switch at launch; the smoke check writes one marked text; v38: launch step 9 includes Phase 4's release checks and the footer sign-in switch, the portal footer too; a weekly look at the unanswered list; v37: "Distributor sign in" released in the website footer at launch, next to "Become a distributor" (owner, 6 December 2026, "Footer only"); the portal's header and footer follow the website's; the admin home shows when the unanswered list is full; v36: the website's header menu gains Distributors and Supermarkets with no sign-in link (owner, 6 December 2026), so §2 and launch steps 9 and 10 change; Phase 4 uptime check, personal-data step, tables and tests; v35: Phase 4 after the five-reviewer review, with the owner's answers of 6 December 2026: §2, §5.3 grants, §7 recovery, §11.1 smoke check, check:auth and failure table, §13 stage 10 and §14; v34: Phase 4, the For distributors and For supermarkets pages and Ask Charis, added with the owner's approval of 6 December 2026, §2, §5.3, §7 and §14; v33: the supermarket money fixes, owner, 6 December 2026: §5.3 rows for `admin_sm_restore_candidates` and `admin_sm_outlet_choices`, and `my_payout_lines` reads the reason saved on each payout line; v32: the website's top menu returned to what it was before, so "Become a distributor" is in its footer only and "Distributor sign in" is released in the footer only at launch, owner, 6 December 2026: "menu returned to what it was before", §2, §11.1 steps 9 and 10; v31: the portal review fixes, owner, 6 December 2026: the "branch linked" and "money due" distributor emails (the money-due email states the net, due less adjustments still owed back, and is sent when that net rises or falls while above ₦0) and the contact details in "contact Charis now", §9, the sign-up guidance for a link opened elsewhere, §5.1, and `my_voided_payouts.settled_kobo`, §5.3; v30: supermarket invoice copies out of date when the money received changes, and a lost supermarket invoice PDF re-made by staff, owner, 6 December 2026, §5.5, §8; v29: a "Payment submitted" alert clears itself when its order leaves Payment under review, and a new one is raised when the order returns to review with a receipt, owner, 6 December 2026, §6; v28: the website's "Page not found" page, a "Where to buy" link on each product page, and "Become a distributor" in its navigation and footer, owner, 6 December 2026, §2, with launch step 9 releasing only "Distributor sign in", §11.1; v27: the owner's decisions of 6 December 2026 on payout records: Void, then choose; Settled outside the site, with undo; §5.3 rows for `sm_adjustment_settlements`, `my_voided_payouts` and the new `my_settlements`, §14; v26: doc corrections, owner, 6 December 2026: `recheck_notification_job` in the server key's grants (§5.3) and the retry rule (§9), the launch backup gate after production exists (§11.1), and the payout phone fields in the data-removal steps (§7); v25: Where To Buy shows no shop contact details, owner, 6 December 2026, §14; v24: the owner's answer of 6 December 2026 on review round 2 of PR #39, the Void tick, §14; v23: the owner's answers of 6 December 2026 on the review of PR #39, §14; v22: the §5.3 access rows for `sm_adjustment_settlements` and `my_voided_payouts`, owner, 6 December 2026; v21: the owner's Phase 3 follow-up decisions (payout email method, a typed payout account kept through a password reset, void with a reason, no correction without a share, no forfeit email, Settled by hand), owner, 5 December 2026, §14; v20: the Contact page's top row is Phone and Email only, and its one form has a three-way switch (General, Supermarket, Distributor), owner, 5 December 2026, §2 and §14; v19: the public website moved into this repo as `apps/website`, and the old `charis-website` repo archived, owner, 5 December 2026, §11.4, with the owner's approval of 5 December; v18: Phase 3, supermarket orders and distributor earnings, and the Where To Buy website tests, added with the owner's approval of 5 December; v17: Phase 2, Where To Buy, added with the owner's approval of 4 December; v8 to v16: the project owner's decisions of 30 November, §14; v5 to v16: fixes from architecture reviews; v2: admin split into its own app; v3: Cloudflare for DNS and hosting; v4: build and test everything locally first, and cut features the first release doesn't need — see §1.1)
**Repo:** `charis-foods/charis-platform`
**Read with:** `docs/PRD.md` (what), `docs/DESIGN.md` (how it looks), `CLAUDE.md` (rules for building), `docs/mockups/` (agreed screens)

The Charis platform is three web apps on one database:

| App | Address | Who uses it | Mockups |
|---|---|---|---|
| **Distributor portal** (`apps/portal`) | `distributors.foodsfromcharis.com` | Distributors and applicants | `docs/mockups/distributor/` |
| **Staff admin** (`apps/admin`) | `admin.foodsfromcharis.com` | Charis staff (admins) | `docs/mockups/admin/` |
| **Public website** (`apps/website`) | `foodsfromcharis.com` | Everyone | the live site itself (§11.4) |

All three are built from this repo. The portal and the admin share the Charis styles through `packages/shared`; the website keeps its own CSS. All three read the one Supabase database and deploy together from the `release` branch (§11.1).

**Phase 2 (Where To Buy)** adds the public website's Where To Buy page, which searches the shops staff publish, and an **Outlets** section in the staff admin. Both read the same database. Its full design is ARCHITECTURE Part W; this document records what it changes here. Its database (stage 8, step 1), the admin Outlets screens (step 2) and the website page with its browser tests (step 3, now in `apps/website`) are built; the website page is released only after the production database exists (§W8 step 7).

**Phase 3 (supermarket orders and distributor earnings)** adds a **Supermarkets** section to the staff admin, where staff enter supermarket orders, deliveries, payments and distributor payouts, and **My supermarkets** and **Payouts** to the portal, where a linked distributor sees their shares and payouts and keeps a payout bank account. Supermarkets have no login. Its full design is ARCHITECTURE Part S; this document records what it changes here. It is built (stage 9) and goes live after Phase 1 and Phase 2 are in production.

**Phase 5 (business records)** adds a private ledger to the staff admin: admins record every naira that leaves the business and every naira that comes in other than sales (expenses, salaries, loans, machinery, owner money, other income), and the database works out monthly profit, cash and year reports, reading sales and payouts from the Phase 1 and Phase 3 tables. Distributors see none of it. Its full design is ARCHITECTURE Part R; this document records what it changes here.

**Phase 6 (the Charis Blog)** adds a blog to the public website at `foodsfromcharis.com/blog`, with posts, author pages, topic tags, share cards, a sitemap and RSS, and a **Blog** section in the staff admin where staff write, preview, publish, edit and take down posts and keep a short author profile. The website's Worker gains a small script that writes each post's share tags (owner, 6 December 2026, D2). Its full design is ARCHITECTURE Part B; this document records what it changes here.

This document describes how the platform is put together: the parts, where each business rule is enforced, the database, and how it is deployed. Where it adds to the PRD it is marked **Decision** (§14). Facts only Charis can supply are settings, never hard-coded.

---

## How this document is organised

This is the one architecture document for the whole Charis platform: the public website (`apps/website`), the distributor portal (`apps/portal`), the staff admin (`apps/admin`) and the one database. `docs/PRD.md` says what to build, `docs/ARCHITECTURE.md` how it is built, `docs/DESIGN.md` how it looks, and `docs/mockups/` holds the agreed screens. The work was first written phase by phase; on 7 December 2026 the phase documents were joined here, by area (owner).

| Sections | Area | Apps | Built as | Builds on |
|---|---|---|---|---|
| §1 to §14 (core) | The platform, distributor ordering and the staff admin | portal, admin, database | Phase 1 | |
| Part W | Where To Buy | website, admin | Phase 2 | core |
| Part S | Supermarkets and distributor earnings | admin, portal | Phase 3 | core; Part W (outlets become supermarket branches) |
| Part F | For distributors, For supermarkets and Ask Charis | website, admin | Phase 4 | core; Part W (Where To Buy's look and public functions) |
| Part R | Business records | admin | Phase 5 | core; Part S (supermarket payments and payouts, which the reports read) |
| Part B | Blog | website, admin | Phase 6 | core; Part F (text rules and the public-function pattern); Part W (the draft, publish and delete-draft pattern) |
| Part H | Help in the admin and the portal | admin, portal | Phase 7 | core; Part F (Ask Charis's matching and answer rules) |
| Part P | Customer prices | admin, portal, database | Phase 8 | core; Part S (supermarket prices and distributor shares) |

A § number with no letter is a core section; §W5 is section 5 of Part W. Requirement numbers (FR, AC, DASH, NOT, DES) are unchanged and unique across the parts. Every core rule applies to every part, and the core wins on anything shared by several parts. **Which document wins:** for the core, `docs/ARCHITECTURE.md` wins on wording and behaviour, `docs/DESIGN.md` on colour, size and state (only its verified values are used), and the mockups on layout. Where a part states its own rule, that rule applies to its screens: in Part F the PRD wins on wording and behaviour; in Parts W, S and R the written design wins over the mockups where they differ; Part B's blog home follows DESIGN §B2.1's owner decision over its mockup.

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
| Idempotency keys on every action | Keys for `place_order` and `submit_payment`. Other order actions send the version shown, so a repeat or a stale screen is refused (§7.2). Phase 5 business records are the exception: every write takes a request key (§R6.0) | — |
| A cloud staging database | The local Supabase stack is the test environment. One cloud project (production) at launch | Real users exist and changes need a rehearsal |
| Preview deploys | GitHub Actions (`.github/workflows/tests.yml`) runs every test suite on a fresh local Supabase stack for each pull request and each push to `main`; it deploys nothing | After the first deploy |
| Automated screenshot comparison and a bundle-check script | Charis reviews screens against the mockups (DES-10). A one-line lint rule stops the apps importing each other | — |
| Nightly clean-up of unused receipt uploads | They stay in the private bucket | Storage use grows |
| Working-days calendar | Calendar days (§14) | Charis asks for it |
| VAT, discounts, invoice expiry, stock reservation | Not in this release (§14) | Charis decides |
| Split staff roles and an invite feature | One admin role; the lead developer adds people (§5.4) | The team grows |
| A secret key for the bank account lock | Only the database owner can change it (§5.5) | — |
| Reports page | Queue counts and the DASH-06 totals on the admin home page; Phase 5 adds the business-records reports (Part R (Business records)) | Charis asks for more figures |
| Server rendering or a build-time page per post for the website | The website stays a single-page app. Only `/blog`, `/blog/*` and `/sitemap.xml` run a small Worker script that writes the page's title and share tags into the built page, and the sitemap and RSS (Phase 6, owner, 6 December 2026, D2; §B7) | Search or sharing needs more than tags |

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
- The **public website** lives in this repo as `apps/website` (ported from `charis-foods/charis-website` on 5 December 2026, §11.4) and keeps its pages and look, apart from Where To Buy (Phase 2), a "Page not found" page for unknown addresses, a "Where to buy" link on each product page, and "Become a distributor" to `https://distributors.foodsfromcharis.com/register` in its footer (owner, 6 December 2026). Its header menu is Home, Our Products, About Us, Where To Buy, Distributors, Supermarkets and Get In Touch, with no sign-in link (Phase 4; owner, 6 December 2026: "it should be distributor and supermarkets there thats it"); "Distributor sign in" to `https://distributors.foodsfromcharis.com/sign-in` and "Become a distributor" are buttons on the For distributors page, and "Distributor sign in" is added to the footer next to "Become a distributor" in launch step 9 (owner, 6 December 2026: "Footer only"). It never links to the admin site. Its real pages are `/`, `/about`, `/where`, `/contact`, `/distributors`, `/supermarkets` (Phase 4), `/product/{syrup,grain,meal,oats,date}` and (Phase 6) `/blog`, `/blog/{slug}` and `/blog/author/{slug}`, with `/sitemap.xml` and `/blog/rss.xml`; the portal links only to these and to the social addresses the site itself uses. The footer's Blog link goes to `/blog` (on the portal, `https://foodsfromcharis.com/blog`) behind a blog switch turned on once the first posts and the Worker are live (§B10). The Contact page shows only Phone and Email at the top (its Location item and, later, its "Become a distributor" item were removed). Below them is one form with a three-way switch: "General" loads the contact form, "Supermarket" loads the stockist enquiry for shops and supermarkets, both sending through Web3Forms, and "Distributor" loads no form but is a link to the portal's register page (owner, 5 December 2026: "we should not have two forms on the contact us.. it should be one form for general and supermarkets.. maybe you can switch it. on the same form so it has different forms when you switch it.." and "this can be better we have a button under become a distributor it is not aligned with the others.. bad design..we need a better way.. maybe we take it off from here and leave phone and email and in the contact form where we hve general  supermarket, distributor.. each load a different form.. distributor does not load it just takes you to the distributot page").
- The **portal** reproduces the website's header and footer (DESIGN §4) and links back to public pages.
- **Phase 2:** the website's Where To Buy page (`/where`) calls two public database functions, `search_outlets` and `outlet_places`, with the publishable key and no sign-in (§W1, §W4).
- **Phase 4:** the For supermarkets page reads nothing from the database, and For distributors reads the answers for its Questions section. Ask Charis, a free question box on every website page (no AI service), calls `website_answers()` and `record_unanswered(q)` with the publishable key, and reuses `search_outlets` for shops in a place; staff manage the answers in the admin's Website answers section (ARCHITECTURE Part F).
- **Phase 6:** the blog pages call `blog_posts`, `blog_post` and `blog_author` with the publishable key, and the website's Worker calls `blog_post`, `blog_author` and `blog_post_slugs` for share tags, the sitemap and RSS; staff write in the admin's Blog section and upload pictures to the public `blog-images` bucket (ARCHITECTURE Part B).
- **Phase 3:** staff admin › Supermarkets (orders, accounts and branches, Who owes us, distributor payouts); portal › My supermarkets and Payouts, shown only to a distributor linked to a branch (§S1, §S9).
- The **admin site** is not linked from anywhere public. Staff bookmark it. Emails to staff (for example "Payment submitted") link to `https://admin.foodsfromcharis.com/orders/:id`; emails to distributors link to the portal.
- The portal and admin share code through `packages/shared` and share one Supabase project per environment. The website (`apps/website`) uses brand assets and the database's public functions (Phase 2's two search functions, Phase 4's `website_answers` and `record_unanswered`, and Phase 6's four blog functions). The website and admin use the blog marks reader in `packages/blog/marks.ts`. The website source imports nothing from `packages/shared` or the other apps.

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
│   ├── PRD.md · DESIGN.md · ARCHITECTURE.md   # one each, for every app and area
│   └── mockups/                      # design snapshots by area, not app code
├── packages/
│   └── shared/                       # used by both apps; never imports from apps/
│       ├── styles/
│       │   ├── tokens.css            # CSS variables from DESIGN §7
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
│   │       ├── layout/               # public-style Header (DESIGN §4), Footer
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
| `/supermarkets`, `/supermarkets/payouts` | Phase 3: approved (shown in the navigation only when linked to a branch) | My supermarkets, Payouts (§S9) |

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
| `/outlets`, `/outlets/new`, `/outlets/:id`, `/outlets/towns`, `/outlets/types` | Phase 2 Where To Buy: outlet list, add and edit with preview and history, towns, outlet types (§W6) | FR-24–28 |
| `/supermarkets/orders`, `/supermarkets/orders/new`, `/supermarkets/orders/:id`, `/supermarkets/accounts`, `/supermarkets/accounts/new`, `/supermarkets/accounts/:id`, `/supermarkets/owed`, `/supermarkets/payouts`, `/supermarkets/payouts/:distributorId` | Phase 3: supermarket orders, accounts and branches, Who owes us, distributor payouts; `/settings` gains the supermarket price and `/distributors/:id` a Supermarkets tab (§S9) | FR-29–38 |
| `/records`, `/records/entries`, `/records/entries/new`, `/records/entries/:id`, `/records/entries/:id/edit`, `/records/salaries`, `/records/loans`, `/records/loans/new`, `/records/loans/:id`, `/records/reports`, `/records/months`, `/records/sales`, `/records/payouts`, `/records/settings` | Phase 5 Business records: monthly report, entries, salaries, loans, reports, months, categories and payees; files open through `get-record-file` (§R9, DESIGN §R2) | FR-50 to FR-56 |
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

**Place order** and **Submit payment** create new records, so each attempt has a UUID **idempotency key**. Before the first call the app saves the key **and the exact request** (the quote hash; or the submission fields and uploaded paths) in `localStorage`, per user and checkout, or per user and order. On reload it only **asks** what happened, with `my_attempt(kind, order_id, key)`, which changes nothing. If the attempt succeeded, the result is shown. If not, the screen shows the saved details and waits for a new press; a page load never places an order or reports a payment. It is removed only after a definite success or a refusal that created nothing, and on sign-out. The admin's New supermarket order form also keeps what staff have typed (not a key) in `localStorage` under `charis-sm-draft:{user}`, for 30 days, until the invoice is issued or they press Start again (owner, 29 December 2026); it is never sent anywhere before Save. A double-click, a dropped connection, or a refresh and resubmit therefore reuses the same key, and the database returns the original result (AC-03.8, AC-05.7). The database rules in §7.2 still hold if the browser loses the key.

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
- Phase 2: closing also asks whether the account's linked Where To Buy shops are hidden or left up, and reopening lists the shops hidden by the close (§W5).
- Phase 3: closing forfeits the distributor's supermarket shares not yet paid out, after showing what will be forfeited (`shown_forfeit_kobo`); a close made by mistake, or as a step in a procedure such as the lost-mailbox close and reopen above, is followed by **Restore shares** once the account is reopened (§S6.3). For a payout, Charis phones the distributor's **trusted number**, set at approval and moved only by staff, not the number on file; changing the payout account or the profile phone needs a fresh sign-in and is emailed (§S6.5 there).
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
| Phase 6: `blog_posts`, `blog_post_events` (append-only), `blog_authors`, `blog_author_events` (append-only), and the `admin_blog_posts` and `admin_blog_post_events` views | live posts and their authors' public fields only through `blog_posts`, `blog_post`, `blog_author` and `blog_post_slugs` | same | read through RLS and the views; change only through `save_blog_post`, `publish_blog_post`, `unpublish_blog_post`, `delete_blog_draft` and `save_blog_author` (own profile) (§B5) |
| Storage `blog-images` (Phase 6) | public read | public read | insert only, into `posts/` or their own `authors/{user id}/` folder; no update or delete (§B8) |
| Phase 7: `help_answers`, `help_answer_events`, `help_questions`, `help_question_events` (both history tables append-only), and the `admin_help_answers` and `admin_help_answer_events` views | — (own answers and questions only through the §H4 functions) | same | read (views); questions through `admin_help_questions()` |
| Storage `records` (Phase 5 receipts and loan papers) | — | — | insert into own folder (`<user id>/<request key>/<file id>`); no read, update or delete; opened only through `get-record-file` |

- A closed account gets nothing. Declined accounts and people with no profile get nothing except `my_account_status()` (status; for a declined account its reason; Charis's contact details) and, with a verified email and no profile, `register_distributor`.
- The cart policies check, on insert and update, that the cart belongs to `current_distributor_id()` and the variant is active; `qty` is an integer from 1 to 100,000 (a check constraint).
- Browser roles have no insert, update or delete grant on any table except the two cart tables, so audit rows cannot be changed or removed through the API.
- **Customer views** run with their owner's rights, are `security_barrier`, list their columns explicitly and filter by `approved_distributor_id()` in the view (`my_profile` by `current_distributor_id()`): `my_order_events` (only `visibility = 'customer'`; actor shown as "You" or "Charis"), `my_invoices`, `my_payment_confirmations` (time, earliest date), `my_balances` (invoice total, received, refunded, balance), `my_closures` (kind, amount refunded, date, customer message, whether a payment confirmation still stands), `my_deliveries` (dates, customer notes, actual date). None returns `reason` or `internal_note`.
- **Admin views** use `security_invoker = true` and also `where is_admin()` (aggregates `having is_admin()`).
- **Phase 5:** the `br_*` tables have no select, insert, update or delete grant for `anon` or `authenticated`. Admins read only through the `admin_br_*` functions and write only through the `br_*` functions, each checking `is_admin()` (§R4, §R7).
- `public_settings` exposes only `lead_time_days` and Charis's public contact details, to signed-in distributors.
- **Grants fail closed.** The first migration revokes default privileges on tables, sequences and functions in `public` from `anon`, `authenticated` and `service_role`, and function `execute` from `PUBLIC` for the migration role everywhere. Each migration then grants exactly what is listed: `anon` only `locations` and, for Phase 2, execute on `search_outlets` and `outlet_places`, which return published shops' public fields only, and, for Phase 4, execute on `website_answers`, which returns answers that are on, and `record_unanswered`, the only `anon` write, which can add only bounded unanswered texts (§F3.3, §F4) (it has no session to check), and, for Phase 6, execute on `blog_posts`, `blog_post`, `blog_author` and `blog_post_slugs`, which return live posts and their authors' public fields only (§B5.3); `authenticated` its RPCs, views and helpers; `service_role` only what the Edge Functions need (`claim_notification_job`, `recheck_notification_job`, `finish_notification_job`, `finish_invoice_pdf` and their reads, and Phase 5's `record_file`, executable by it alone). Trigger functions and every owner-only function live in a `private` schema that the API does not expose and `service_role` cannot use. pgTAP compares actual grants with the list, and checks that every table in §6.1 is in the table above.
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
- Phase 3: supermarket invoices follow the same rule. One with money owed is issued, and its PDF downloaded, only while its account equals the ready account; after a change, or once the money received has changed since the copy was issued (owner, 6 December 2026), it appears in the `sm_new_version` queue until an updated copy is issued, except a fully paid order whose LPO number is unchanged (owner, 10 December 2026; §S11) (§S6.1).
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

(Phase 7's `help_answers`, `help_answer_events`, `help_questions` and `help_question_events` are in §H3.)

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

**Phase 2 (Where To Buy)** — `outlet_types`, `outlet_towns`, `outlets`, `outlet_products`, `outlet_events` (append-only, `private.keep_fixed`), `outlet_town_live` (a town's first shop on the website; written only by the `mark_town_live` trigger, never removed); columns and rules in §W3. Admin-only read (RLS `admin_read`, views `admin_outlet_list`, `admin_outlet_events`, `admin_outlet_towns`, `admin_outlet_types`); signed-out visitors reach them only through the two search functions. `outlet_towns` and `outlet_types` are in the `settings_history` trigger list.

**Phase 3 (supermarket orders and distributor earnings)** — `sm_accounts`, `sm_branches` (a branch is a Phase 2 outlet), `variant_sm_prices`, `sm_events` (append-only), `sm_orders`, `sm_order_lines`, `sm_invoices`, `sm_returns`, `sm_payments`, `sm_refunds`, `sm_credit_moves`, `payout_accounts`, `payout_account_history`, `distributor_payouts`, `payout_lines`, `payout_checks`; columns and rules in §S4. Supermarket orders take their numbers from the same `private.order_number_seq` and `private.invoice_number_seq` as distributor orders (one invoice series), and accounts theirs from `private.sm_account_ref_seq`. Money (invoice total, margin, share, received, balance, paid out, owed, statuses) is worked out by the `sm_*` SQL functions, never stored. `variant_sm_prices` is in the `settings_history` trigger list. `distributors` gains `trusted_phone`, `trusted_phone_set_at` and `trusted_phone_reason`; `notification_jobs` gains the nullable `payout_id` and `about`.

**Phase 4 (For distributors, For supermarkets and Ask Charis)**: `website_answers`, `website_answer_events` (append-only), `unanswered_questions`; columns and rules in §F3.

**Phase 5 (business records)** — `br_requests`, `br_category_groups`, `br_categories`, `br_payees`, `br_staff`, `br_loans`, `br_entries`, `br_entry_versions`, `br_files`, `br_months`, `br_month_events`, `br_change_history`; columns and rules in §R4. Report figures are worked out by `private.br_*` functions, never stored.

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
| `update_profile(fields)` | pending or approved | changes contact, business, phone, location and address only; event; Phase 3: a phone change also needs a fresh sign-in and is emailed (§S6.5) | AC-01.5 |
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
| Phase 2: `save_outlet`, `publish_outlet`, `hide_outlet`, `delete_draft_outlet`, `save_outlet_town`, `save_outlet_type`, `move_outlet_type`, `admin_outlets_linked_to`, `outlet_problems` | admin | §W4.1, §W5 | FR-24–28 |
| Phase 2: `search_outlets`, `outlet_places` | anyone (`anon` too) | published shops' public fields only; `Cache-Control: public, max-age=300` | FR-20–23 |
| Phase 4: `website_answers()` (anyone, `anon` too), `record_unanswered(q)` (`anon` only) | signed-out visitors | §F4; answers cached 5 minutes, so an edit shows within 10 | FR-43–46 (phase 4) |
| Phase 4: `admin_unanswered_questions`, `save_website_answer`, `dismiss_unanswered`, `dismiss_unanswered_older`, `answer_unanswered` | admin | §F5 | FR-45–46 (phase 4) |
| Phase 6: `save_blog_post`, `publish_blog_post`, `unpublish_blog_post`, `delete_blog_draft`, `save_blog_author`, `my_blog_author`, `admin_blog_author_choices` | admin | §B5.2 | FR-65 to FR-69 (phase 6) |
| Phase 7: `help_answers`, `ask_help`, `my_help_questions`, `seen_help_replies` | signed in (pending or approved distributor, admin) | §H5 | FR-70 to FR-73 |
| Phase 7: `save_help_answer`, `admin_help_questions`, `reply_help_question`, `close_help_question` | admin | §H5 | FR-72, FR-73 |
| Phase 3: supermarket accounts, branches, orders, delivery, returns, payments, refunds, credit moves, write-offs, distributor links, forfeits and restores, payouts, the payout check and the trusted phone (`create_sm_order`, `record_sm_payment`, `record_payout` and the rest) | admin | §S6, §S8 | FR-29–36 |
| Phase 3: `set_payout_account` (read back through the `my_payout_account` view) | approved distributor, fresh sign-in | §S6.5, §S8 | FR-37–38 |

Owner-only functions, in `private`: `open_admin_enrolment`, `activate_admin`, `set_bank_account_lock`, `set_owner_contact`, `mark_pdf_missing` (so Retry can make a lost PDF again). Each writes history and sends an owner notice. **The only changes ever made to production by hand** are these, and: creating an Auth user for a new admin (§5.4), setting or rotating the two kinds of Vault value (function addresses and the webhook secret, with `vault.create_secret` / `vault.update_secret`, written in the runbook, followed by a test notification and a dated note), the Auth settings in §11.1, changing a lost login email (§5.1), the personal data checklist below, and §8's restore. The Access list and Cloudflare settings are outside the database and are changed only as §5.4 and §11.1 say. CLAUDE.md points here.

**Removing personal data (Decision): by hand, on request.** There is no built function in this release. The lead developer checks that no order is open and that any period the law or Charis requires has passed, then, recording each step and the request in a dated note kept with the owner notices: (1) closes the account if it is approved; (2) deletes its receipt files **through the Storage API** (Supabase says SQL leaves them behind); (3) replaces names, email, phone, address, payer, note and free text in the profile, events, snapshots' contact fields, submissions, credits, deliveries, notes, jobs, and the messages and reasons in reviews, closures and confirmations, and (Phase 2) the contact fields of any shop listing that holds their details and its `outlet_events.changes`, and (Phase 4) deletes any `unanswered_questions` row holding their words (`dismiss_unanswered`) and clears their details from any Website answer and its `website_answer_events.changes` (with the same removal setting), and (Phase 7) deletes their `help_questions` and `help_question_events` and clears their details from any Help answer and its history (§H3.5), and (Phase 3) the person's `payout_accounts` and `payout_account_history` fields and `trusted_phone`, and the `phone_number_called` and `trusted_phone_at_record` numbers on `distributor_payouts`, keeping `distributor_payouts.account_snapshot` (a business record of money sent) with the number cut to its last four digits, for that person's rows only; when a supermarket asks, its contact name, phone and email on `sm_accounts` and the account snapshots on its orders are replaced the same way, and its invoices keep the business name; (4) deletes the Auth user (`distributors.user_id` is nullable, `on delete set null`; actor ids have no foreign key). Supabase's backups age out after 7 days. Amounts, dates, references, order lines and **issued invoice PDFs, with the buyer's name and address on them**, stay as business records (said in the terms; Charis's adviser confirms it before launch). The snapshots' immutability trigger allows only this owner step. It is rehearsed once in stage 6.

**Phase 5 personal data:** for a former staff member or a payee, the same steps also cover the business records listed in §R8.4: amounts, dates, kinds, categories and months are kept; names, notes, references and reasons (and their copies inside the version, history and request records) are replaced with "Removed {payee id}"; their files are deleted through the Storage API. A lender's details are not removed while a loan from them is not paid off.

**Phase 6 personal data:** a blog author's name, role, bio and photo are kept on their posts after they leave, by the owner's decision (6 December 2026, D5), and My blog profile says so before they save. A wrong or unconsented picture, and a person named in a post who asks to be removed, follow the removal steps in §B9 (files deleted through the Storage API; old words cleared from the blog history with the same removal setting).
**Phase 7 personal data:** Help questions and replies follow §H3.5.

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
- **Phase 2 outlets:** the caller's `admins` row, a transaction lock on the saved id (and on name and town), then distributor, outlet type, town, outlet (§W5).
- **Phase 5 business records:** the caller's `admins` row, the request key, month locks lowest first, the loan row, staff rows in id order, then the entry or loan row (§R6.0).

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
- **Phase 3:** the same reference rule spans supermarket payments: `private.check_credits` also searches `sm_payments`, so one bank reference is used once across distributor and supermarket orders unless it is recorded as shared (§S6.4).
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
| `invoices` | **private** | one PDF per invoice version | path `{invoice_id}.pdf`; written once by `invoice-pdf`; no browser access. A supermarket receipt is never stored: `invoice-pdf` makes it on each staff request (§S6.1) |
| `product-images` | public read | catalogue photos | write by admins only |
| `blog-images` | public read | Phase 6 blog pictures and author photos | paths `posts/{uuid}.(jpg\|png)`, its `-card` copy, `authors/{user id}/{uuid}.(jpg\|png)`; insert only, admins only; no update or delete; 5 MB after shrinking; `image/jpeg, image/png`; not in the backup, so staff keep the original photos; see §B8 and §B9 |
| `records` | **private** | Phase 5 receipts and loan agreements | path `{admin user id}/{request key}/{file uuid}`; insert only, own folder, admins only; no browser read, update or delete; 10 MB; `application/pdf, image/jpeg, image/png`; opened only through `get-record-file`; not in the backup (owner, 6 December 2026), see §R8 |

**Viewing.** Signed links work for anyone who has them until they expire, which AC-05.9 does not allow, so none are used. `get-receipt` and `invoice-pdf` are called with the user's own session. Each asks the database as that user (`can_read_receipt`, `can_read_invoice`, or `can_make_invoice_pdf` to make one; §5.2), and only then reads the file with the server key and streams it with `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`. The address alone returns 401. Nothing can stop a permitted person sharing a file they downloaded. Emailed links always go to a page that requires sign-in (NOT-05, NOT-06).

**Backup (Decision): Supabase's own.** The production database is on Supabase's paid plan, which backs it up every day and keeps 7 days. We build no backup system of our own. Supabase's backups do not include stored files (receipts and invoice PDFs), only the database records about them. The project owner accepted this on 30 November 2026:

- **What is backed up:** order, invoice, payment and bank credit records. Restoring a backup loses any records made after it.
- **A lost invoice PDF** can be made again from its saved invoice: the lead developer runs `mark_pdf_missing` (§7), then Retry. The new file may not be byte-for-byte the same as the one sent. A lost supermarket invoice PDF: staff use "PDF file missing" on the order (`remake_sm_invoice_pdf`), which makes it again from the saved version and records the new fingerprint (owner, 6 December 2026).
- **A lost receipt** cannot be recovered. A payment is confirmed from the bank, not the receipt. If one is lost before review, Charis checks the bank and asks the distributor for it again. The PRD rule to "retain the original" when a receipt is wrong does not cover this kind of loss.
- **After a restore,** a receipt uploaded since the backup may still be in storage with no record pointing to it, and a file deleted since the backup does not come back.
- **Revisit this** if Charis needs receipts as dispute, audit or tax evidence.

**If data is ever damaged:** put up the maintenance page, restore the latest good backup in the Supabase dashboard, and before reopening an admin checks every open order against the bank and cancels, with a message, any that is not certain. The lead developer moves the order, invoice and dealer number sequences forward so no number is used twice, and runs `check:auth`. Admins then re-check published and hidden Where To Buy shops, (Phase 6) the Blog list against the website, publishing again what should be live (§B9), and (Phase 4) the Website answers, since changes after the backup are lost; unanswered questions since the backup are gone. Phase 3: supermarket invoice PDFs are not in the backup, so each current one is re-made with `issue_sm_invoice_copy`; `private.sm_account_ref_seq` is moved forward too; and before any supermarket work or payout, every supermarket order, delivery, return, payment, refund and write-off made since the backup is re-entered from the invoices sent, the delivery notes and the bank statement, each account's balance checked against them, and every distributor payout since the backup checked against the bank statement and re-entered if missing (§S13.1).

**Phase 5 after a restore:** in this order, before any new record: finish the Phase 1 and Phase 3 re-entry and bank check above; write down, from the Months CSV kept outside the system, every month that was locked at the time of loss; reopen with the reason "Restored from backup" every month that came back locked and has records to re-enter; re-enter the Phase 5 records made since the backup; then lock again every month that was locked at the time of loss (with no saved CSV, every past month that has records), and run `check:auth` (§R8.3).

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
- **Content.** Emails use the job's saved `payload`. The app's own text in an email never states an account or an amount to pay; it says to check the portal (Charis's message is included as written). **Exception (Decision, 4 December 2026):** the Phase 3 payout emails (recorded, corrected, voided) state the amount and the last four digits of the account paid, and the `share_due` email states the net amount owed to the distributor (the owner approved the email with an amount, 6 December 2026). Phase 3 adds the distributor emails for a payout recorded, corrected or voided, a payout account changed, a phone changed and a trusted phone set by staff (§S11), and (owner, 6 December 2026) a supermarket branch linked and money due (below); supermarkets are emailed nothing.
- **"Contact Charis now" (owner, 6 December 2026).** The payout account changed, phone changed and trusted phone emails end "If this wasn't you, contact Charis now on {contact phone} or {contact email}.", using the contact phone and email in the settings (only the one that is set, or the website's contact page, foodsfromcharis.com/contact, if neither is). `private.distributor_email` adds them.
- **Branch linked and money due (owner, 6 December 2026).** Two distributor emails, queued by deferred triggers when the transaction commits, never with bank details:
  - `branch_linked` (about `branch`), when a supermarket branch is linked to an approved distributor. Subject "A supermarket branch is linked to you"; text "Charis has linked {account, branch, label} to you. Its orders, and your share of each, will show in the portal under My supermarkets.", plus "Branches linked to you now: {list}." when more than one is linked, so the newest email, which replaces an older unsent one, loses nothing. Still true while that branch is linked to that distributor and the distributor is approved.
  - `share_due` (about `share_due`), when what Charis owes a distributor changes. Subject "Money is due to you from a supermarket"; text "A supermarket has paid its invoice {invoice number} in full. Charis now has {net due} due to you from supermarket orders." when the net rose because that order became due (there is no baseline, or the net is above it), otherwise, including every fall, only "Charis now has {net due} due to you from supermarket orders.", then "Charis pays it into your payout account and will phone you to confirm this account before paying." (with "Add your payout account under Profile in the portal so Charis can pay you." when none is saved) and "See the details in the portal under My supermarkets." The figure is the net (owner, 6 December 2026): what Charis will actually pay, the shares due less any adjustments still owed back (the sum of `sm_owed` over orders that are due or adjusted, never below ₦0), the same figure the portal shows as "Due to you"; with a net of ₦0 or less no email is queued. It saves that amount (`payload.due_kobo`) and is still true only while the distributor is approved and the net is exactly that amount, so it never says Charis owes more than it does. **When it is sent (owner, 6 December 2026):** the check runs for the distributor at commit whenever one of their supermarket orders changes (due or adjusted), a payout is recorded or voided, or a settlement is made or undone. Its baseline is the latest share_due email, not skipped, created after the distributor's latest payout still standing or settlement made on its own and still standing (a voided payout, the settlements a "they kept the money" void creates, and an undone settlement count as never made, so such a void with an unchanged net sends nothing). A new email is queued when there is no baseline or the net differs from it, so a rise and a fall are both told: "Send 'Charis now has ₦70 due to you' when it goes down but is still above ₦0. If it falls to ₦0, send nothing new; the portal shows it, and any payout email explains it." A newer email replaces an unsent older one.
- **Only the latest email can be sent (Decision, 3 December 2026; NOT-01).** A distributor email can be sent, or resent, only while it is the newest distributor email for its order, and the order has not changed since it was written. Each job saves the order's `version` (`order_version`), and every order change raises it (§6.2). An email that tells the distributor how to pay ("invoice ready") also needs the current invoice's account to be allowed, and "do not pay until you receive a new invoice" needs it still not allowed (§5.5); a bank change does not raise the order version. Account emails (approved, declined, closed, reopened) follow the same rule per distributor: the newest one, for the latest review. Writing a newer distributor email marks older unsent ones (`pending`, `failed`, `unknown`) as replaced by it; a `pending` one becomes `skipped` with "A newer email replaced it". So an order never has more than one email waiting, and a closed order's newest email is its closing email, or the cancelled-order receipt email if a receipt arrives after cancelling. One rule covers every template, with no list per email.
- **Later emails restate the current position (Decision, 3 December 2026).** Because a newer email replaces an unsent older one, each distributor email repeats the key earlier facts that are still true when it is written, so whichever email arrives tells the current position. "Delivery date set", "new delivery date", "delivered" and "delivery record corrected" also say the payment is confirmed. "Further payment recorded" and "refund recorded" add the position from the order's status (`private.position_words`): confirmed with the earliest delivery date, confirmed with the delivery date, confirmed and delivered on a date, Charis is checking the payment, or check the portal for what Charis needs. On a confirmed, scheduled or delivered order where received less refunded is below the current invoice total, these and the delivery emails add "You still owe Charis money. Check the portal for your balance." (`private.balance_words`, no amount). Voiding a credit on an order that stays waiting on the distributor sends "Payment removed" with what the distributor needs to do, never "You do not need to do anything now". "Invoice ready" is written only for a revised invoice (version 2 or later) whose PDF finishes while its account is allowed, so it never replaces "do not pay until you receive a new invoice". "Invoice ready" and "you can pay" for an order waiting on the distributor (`private.pay_words`) add "If you have already paid, do not pay again: send another receipt" (no payment found) or "Check the portal for what is pending before you pay" (short payment). The added words never state an account or a new amount (§5.5, NOT-01).
- **Payment corrections on a confirmed order (Decision, 3 December 2026).** `correct_payment` emails the distributor only while the order is waiting on them (`payment_needs_attention`). A correction on a confirmed, scheduled or delivered order sends no distributor email; the portal shows the new position.
- **Which distributor emails are sent (Decision, 4 December 2026).** Payment confirmed (and further payment recorded), delivery date set or changed, delivered, delivery record corrected; Charis needs something (no payment found, another receipt, balance pending, payment corrected or removed while waiting on the distributor); the bank change ("do not pay yet", then the revised invoice or "you can pay"); order cancelled, refunded or reopened, refund recorded, and a receipt after cancelling; account approved, declined, closed or reopened. Not sent, because the distributor sees them on the site: the first invoice of a new order, "we received your receipt", and "new invoice, nothing more to pay". Staff still get "payment submitted". Phase 7 adds `help_reply` ("Charis has answered your question", about `help`, §H7).
- **History (Decision, 4 December 2026).** Every job stays in the database. A sent email is never sent again. An order's, a distributor's and the All emails lists show only emails that were sent, as a record with no Resend.
- **Staff and owner emails** are outside this rule. The admin "payment submitted" and "receipt after cancelling" emails are sent while that submission is the latest and the order is still under review (or still cancelled); "new application" while the application is pending; owner notices (§5.4) and the test email always.
- **Admin view.** "Unsent emails" on `/notifications`, and the count on the admin home, list emails where `public.can_resend` is true: `failed`, `unknown`, `pending` older than 5 minutes or `sending` older than 10 minutes, not replaced, and still true (NOT-03). Only these have Resend. A failed or unknown email that a newer email replaced, or whose order has moved on, leaves the list and the count (Decisions, 3 and 4 December 2026); the portal shows the current position. "Sent" is shown as "Accepted by the email provider".
- **Resend.** `resend_notification` locks the order and the old job, refuses one already replaced or skipped, and refuses a distributor email that is no longer the latest or whose order has changed: the admin is told "A newer email or a later change has replaced this one. The portal shows the current position.", and an unsent one is marked `skipped` ("The order changed"), so it leaves the unsent list and the home count; a sent one stays in the history unchanged. Otherwise it creates a new job with the same payload, linked with `replaced_by`, and the admin is told it is queued; the list then shows when the email provider accepts it. The recipient is looked up again, so a corrected address works; both stay recorded. Owner contact alarms keep their saved recipient. A stale `pending` job is marked failed first. For `unknown` or stale `sending`, the admin is told the first may have arrived and must confirm. A `sent` email is refused ("This email was sent. Sent emails are kept as a record and are not sent again."); after a bounce, staff contact the distributor directly (Decision, 4 December 2026). The still-true check applies to staff and owner emails too.
- The dashboard notification exists independently of email (NOT-04). Verification and password emails come from Supabase Auth and create no job: the sign-in screen offers "send again", and the email owner's daily check (§11.1) covers them.
- **`EMAIL_MODE`** must be set: `send`, `log` (records the email and marks it sent) or `fail`. The function refuses `log`, `fail` and a changed `RESEND_BASE_URL` unless `APP_ENV=local`, and marks the job failed if a needed variable is missing. Local Auth emails go to the local Supabase inbox.
- With no recipients, the admin email job is saved as `failed` with that reason and the event still succeeds.
- Links use `PORTAL_URL` for distributor emails and `ADMIN_URL` for admin emails.
- **Look (owner, 16 December 2026: "make our email template a lot better in look").** Every email is sent as HTML and as the same plain text. `send-notifications/render.ts` turns the saved text into the Charis design (DESIGN §5a): the subject as a heading, "Dear …," as the greeting, "From Charis: …" in a message box, lines starting "- " as a list, the link as the pill button with the address under it, and the sign-off. The saved payload and the text are unchanged. Every typed word is escaped. The logo is `https://foodsfromcharis.com/email/charis-logo.png` (`apps/website/public/email/`), so the website is released before the function that uses it. `scripts/email-auth-templates.ts` writes the Supabase Auth emails in the same design into `supabase/templates/`.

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
7. **Production smoke check**, creating no distributor or order: `/version.json` on the portal and admin shows the released commit (and on the website's `workers.dev` address; the website's domain moves in step 9); deep links refresh; sign-in pages work; an anonymous call to each table, view and function is refused, except reading `locations` and calling `search_outlets`, `outlet_places`, `website_answers` and (Phase 6) the four blog functions (Phase 4: `record_unanswered` is checked here by its grants only and never called in the smoke check; the one real question at step 9 is the only production write of that kind, §F9; a `curl` of `website_answers`; the unanswered write is proven on the local stack, since no test data goes into production; at step 9 the `curl -i` and edit-timing checks use a real answer edit during the owner's read-through); admin sign-in requires the code; an admin password reset works through the code; an account different from the lock is refused; `send_test_notification` arrives and shows as accepted; a verification email arrives for a Charis address that does not then register; the unsent list is empty; `npm run check:auth` passes.
8. Check in the Supabase dashboard that the first daily backup exists. Restore it once into a separate project, check it opens, and delete that project. No distributor is invited and no real order is taken until this restore has passed.
9. **Public website.** Before this, §W8 steps 4 to 6 are done (the gate: `outlet_places` in production returns Port Harcourt with 9 outlets), so Where To Buy is never empty on launch day. Do §F9 (the owner has read and agreed the Website answers; Charis's adviser has confirmed the Ask Charis privacy line; the earnings terms are in the distributor terms; `website_answers()` and its header checked with `curl -i`; the uptime keyword check added). Release the "Distributor sign in" link in the website and portal footers, next to "Become a distributor", in this order: 9a, the one real question, 9b, 9c. (9a) turn on `showFooterSignIn` in `apps/website` in one release and check it on the `workers.dev` address; (9b) attach the domain, below; (9c) in a second release, turn on `apps/portal`'s own switch (the apps share no code); 9c is done when the portal's `/version.json` shows the new commit and the live portal footer, signed out at desktop and 375px, shows Distributors and Supermarkets opening the right website pages and Distributor sign in opening the portal sign-in page (checked by hand and recorded on the launch PR) (for sign in, owner, 6 December 2026: "Footer only: add it to the footer next to 'Become a distributor'; the top menu stays as it is now"; the website's footer sign-in link has its own test in 9a); nothing is added to the menu. The For distributors page's "Become a distributor" and "Distributor sign in" buttons and the footer's "Become a distributor" are already in place (Phase 4). Check the website's links on the `charis-website` Worker's `workers.dev` address (9a). Then, on that address, send the one real question (§F9 Recording); if it does not appear in Questions with no answer within a minute, stop here, before 9b, and fix forward. Then do §11.4 steps 4 to 6: check that the old repo is still archived at `8833272` (copy any urgent fix into `apps/website` and archive it again), attach `foodsfromcharis.com` and `www` to the Worker, and check the live site, including the checks in §W8 step 7 (this step is that step 7). Turn the portal's switch on only after `foodsfromcharis.com` is attached and the live site checked, so its Distributors and Supermarkets links never point at the old site; to undo the launch, turn both switches off again along with the Worker rollback.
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
| `EMAIL_FROM_PORTAL` | function secret (optional) | not set | an address on the verified domain that people can reply to (`orders@foodsfromcharis.com`, owner, 15 December 2026); used for emails whose link goes to the portal (distributors and supermarkets). Staff, owner, sign-up and password emails keep `EMAIL_FROM` (`noreply@`) | not set: portal emails use `EMAIL_FROM`; set but invalid: job marked failed |
| Auth email templates (owner, 16 December 2026) | Supabase dashboard, Authentication › Emails › Templates | `supabase/templates/*.html`, read through `config.toml` | the same four files pasted in (Confirm signup, Reset password, Change email address, Reauthentication) with the subjects in `supabase/templates/subjects.json` | Supabase's plain default emails |
| `private.owner_contact` | database, by its owner | seed | lead developer | owner-only functions refuse |
| Google OAuth client | Auth provider | optional | set | see the Google gate |
| Bank account lock | database, by its owner (§5.5) | seed | lead developer | ordering paused |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SITE_URL` (Phase 6) | the website Worker's runtime variables, set in the Cloudflare dashboard and kept by `keep_vars` | `apps/website/.dev.vars`, written from `.env.local` | the production project address (`https`), its publishable key, `https://foodsfromcharis.com` | `/blog` pages are served without their own share tags; the sitemap and RSS answer 503 (§B7.4) |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` for `apps/website` | the website Worker's build settings | `.env.local` (shared with the other apps) | the production project address and publishable key | the build stops (the same check as the other apps) |

**Releases after launch.** Only the lead developer releases. **Workers Builds deploys the `release` branch, not `main`**, with non-production branch builds off, so merging to `main` deploys nothing. `release` is restricted to them, and only ever fast-forwarded from `main`.

**How a release is run (owner, 31 December 2026).** The GitHub Actions workflow `.github/workflows/release.yml` does steps 2 to 7, in place of the `release.command` script on the lead developer's Mac: Actions > Release > Run workflow, or publish a GitHub release from `main`'s latest commit. It refuses a commit that is not `main`'s latest, has not passed Tests on `main`, or that `release` is not behind; checks that a finished backup is under 26 hours old; prints the pending migrations; runs `supabase db push`; deploys the four Edge Functions; fast-forwards `release`; and waits until the portal's and website's `/version.json` show the commit (the admin's is checked by hand, as it is behind Access). It uses the `production` environment's secrets `SUPABASE_ACCESS_TOKEN` (a scoped token for the production project only: read-only, with Database, Migrations and Edge Functions read and write; it reaches the database itself, so no database password is stored) and `RELEASE_PUSH_TOKEN` (the lead developer's fine-grained GitHub token for this repo only, with Contents and Workflows write, so `release` still accepts only their pushes), which the lead developer adds in GitHub and never puts in a file. Step 1 is the Tests run on the pull request and on `main`; preflights in step 4 are still run by hand before starting it.

1. Apply the pending migrations to a local database built from the **live** migration set and filled by the journey test, then run the §12 checks against both the live and new app code.
2. From a separate release checkout, the only one linked to production, print the linked project and confirm it. Never run `supabase db reset` there.
3. Check that today's Supabase backup exists.
4. Run any migration preflight listed in the affected area. For `20261209000100_blog_validation.sql`, follow §B10.1 before applying it. Run `supabase db push`. Migrations only add, so the live apps keep working; a removal waits for a later release after the apps stop using it. One exception: `20261209000100_blog_validation.sql` replaces the `blog_posts_live_complete` check with a stricter one and replaces blog functions; its way back is a forward migration (§B10.2). Migrations are the only way the schema changes (CLAUDE.md).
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

One `package-lock.json` is committed, versions are pinned, and `.node-version` fixes Node for local and Workers Builds. Each app has `dev` and `build` scripts. All three apps have their `wrangler.jsonc` (the portal's and the admin's with `workers_dev` and `preview_urls` off), `wrangler` is a pinned dev dependency, and every build writes `/version.json` with the app, the full commit and the build time (`scripts/vite-version.ts`; Workers Builds supplies the commit as `WORKERS_CI_COMMIT_SHA`; when that is missing or not a full commit id, as in a manually started build, git does). `scripts/check-dist.ts`, run by `npm run build`, fails if any app's `version.json` is missing or names another commit.

**When something breaks.** A free external uptime check emails the uptime owner and cover about the portal, the public website's home page and Supabase's Auth health address, and (Phase 2) runs a keyword check that `outlet_places` in production returns at least one place, because an empty Where To Buy page looks like a normal "no shops" state, and (Phase 4) the same kind of check that `website_answers` returns at least one answer, because an empty list makes Ask Charis say "I don't have an answer" to everything, and (Phase 6) keyword checks that a chosen live blog post's page carries its own `og:title` and that `/sitemap.xml` contains `<urlset`, because a failing Worker looks like a normal page (§B10.3). The weekly look also notes the number of live blog posts (PRD §B1). The admin site is behind Access, so staff use is its check. **Every day orders are open, the email owner opens the admin home** and clears or passes on applications, payments under review, needs attention and overdue deliveries; each queue shows the age of its oldest item and highlights anything older than 24 hours, except the supermarket "invoices needing a new version" tile, which shows its count and reason only (owner, 10 December 2026). Phase 3 adds the supermarket tiles (`admin_sm_queue_counts`: Supermarket invoices not ready, Supermarket invoices needing a new version, Supermarket delivery date passed, Charis holds supermarket credit, payout details changed, no trusted number, payout check overdue), and Phase 4 adds "Questions with no answer: list full", shown only when 5,000 are kept (and **once a week** (the weekly look; twice a week in the first month after launch, the team's choice in PRD §F11), even when no orders are open, the admin opens Website answers' Questions with no answer and, for the first three months after launch, counts that month's new applications and Supermarket-form emails, noting them with the date in the weekly-look log, a running dated note the admin keeps with the other §11 manual-step records, and noting if no new unanswered question has arrived in 30 days, which may mean recording has stopped), and **once a week** the admin compares the bank statement with the recorded distributor payouts and records the check (§S11). They also look at the unsent count, invoices not ready, and Resend's failed and bounced list (which also covers sign-up email), weekends included when orders are open, with cover named when there is somebody. A scheduled alert is deliberately left out. Workers Builds failure emails go to the lead developer.
**Help questions (Phase 7).** The daily check above also opens Questions for the team on the admin home, and the weekly look does on weeks with no open orders. Once a month for the first three months the weekly-look log also notes how many questions were sent to the team and how many replies were saved as answers. Before launch the owner notes in that log roughly how many how-to questions reached them in the month before (PRD §H11). The email owner replies or passes each question on; their cover does when they are away. Before launch the adviser confirms whether the privacy notice needs "questions you send in Help" (§H10).

| Failure | What people see | Found by | What to do |
|---|---|---|---|
| Site down or bad build | error or blank page | uptime check, build email | roll back the Worker |
| Public website down or blank | `foodsfromcharis.com` shows an error or a blank page | uptime check on the home page, build email | roll back the `charis-website` Worker (before §11.4's step 7, point the domain back to Vercel) |
| Supabase down | sign-in and data fail | uptime check | check its status page; treat no payment as confirmed by phone; resume when back |
| Where To Buy empty or failing (Phase 2) | the website shows no shops or its error state | uptime keyword check on `outlet_places` | check the last outlet changes and grants; republish or fix forward. If the public calls are being abused, a migration revokes `anon` execute on them (§W4) |
| Ask Charis not loading, or unanswered questions flooded (Phase 4) | the box says "isn't available"; or the admin's Questions with no answer shows the full-list notice | uptime keyword check on `website_answers`; the full-list notice | check the last answer changes and grants; fix forward. If `record_unanswered` is abused, a migration revokes `anon` execute on it and updates `check:auth`'s recorded grants and the pgTAP grant lists in the same change (the box ignores its failure), and staff use Dismiss all (§F4) |
| Blog share cards, sitemap or RSS failing (Phase 6) | shared posts show the plain site card; the sitemap or RSS answers 503 | uptime keyword checks; staff's check after publishing | read the Worker's errors in Workers Logs, check the website Worker's variables and the last website release; roll the Worker back if the release broke it (§B7.2, §B7.4, §B10) |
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
  "compatibility_date": "2026-11-26",
  "workers_dev": false,
  "preview_urls": false,
  "observability": { "enabled": true },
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

1. **Add `apps/website/wrangler.jsonc`**, like the other two apps (Phase 6 adds `main`, the `ASSETS` binding, `run_worker_first` and `keep_vars` for the blog script, so the website's Worker is no longer assets only: the full file is in §B7.4):

   ```jsonc
   {
     "name": "charis-website",
     "compatibility_date": "2026-11-26",
     "assets": {
       "directory": "./dist",
       "not_found_handling": "single-page-application"
     }
   }
   ```

2. **Create a Cloudflare Worker `charis-website`** connected to this repo with Workers Builds, set up exactly like the other two (§11.1 "Releases after launch": it builds the `release` branch from the repository root with the build and deploy commands in the Workers Builds table), with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` set to the production project and its publishable key (`sb_publishable_…`; the build refuses any other kind). Before its first deploy, also set its runtime variables `SUPABASE_URL` (the production project address), `SUPABASE_PUBLISHABLE_KEY` and `SITE_URL` (`https://foodsfromcharis.com`) for the Phase 6 blog script (§B7.4); `keep_vars` keeps them through deploys. From then on every release deploys all three apps together.
3. **Test on its `workers.dev` address** (and run Phase 6's read-only Worker checks there, §B10.1 step 3), and compare each route with live `foodsfromcharis.com` at desktop and 375 px (screenshots kept with the release note): reload `/product/oats` directly and confirm its script and stylesheet come back as themselves with the right content types; every page, product pages, Where To Buy against production, the contact form (send a real test message), and a direct link to a deep page such as `/about` to check the page-refresh routing.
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
| Journeys | Playwright, explicitly headless | **Portal** at 375 px and desktop: register → pending (no prices) → approved → order → invoice PDF → pay instructions → upload → flagged → resubmit → delivery date; declined; closed; password reset (valid, expired, reused link); cart kept across sign-ins; copy buttons; a signed-out order link returns to the order after sign-in. **Admin**: each sign-in state in §5.4, including a stack with no admins, lost device and returning admin; approve; accept; flag; reopen; reconcile; cancel; close as refunded; reopen; revised invoice; schedule; reschedule; complete; corrections; resend, including a sent email; confirm fields start empty; double-click Accept shows "Already confirmed". **Interrupted (375 px):** double-click Place order and Submit; connection lost between two uploads, then resume; the reply to `place_order` and to `submit_payment` lost after commit, then a refresh: the result is found and shown, with one order or submission; the same when the call never arrived, where nothing is sent until a new press; a failed call never shows success; other entries kept after an error. **Full journey** (PRD §13) across both apps, which also asserts that the PDF becomes ready with no Retry and that each event's email job reaches `sent` in `log` mode through the real trigger. **Phase 2:** the admin Outlets journeys, and the public website's pages and Where To Buy journeys in `tests/e2e/website/` against `apps/website` (`npm run test:website`; in CI the `website-desktop` and `website-phone` browser jobs). **Phase 3:** the admin Supermarkets and portal My supermarkets journeys and the PRD §13 full cycle (§S12) |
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

- **Phase 5:** access, every refusal, repeats, locks, figures, lists and files in pgTAP (`supabase/tests/business_records*.test.sql`), races in `tests/auth/business_records_concurrency`, and the `records` bucket in `tests/auth/business_records_storage`, as listed in §R10.
- **Phase 3:** access, money, boundaries, the order cycle, payments, distributors, payouts, the statement, emails and profile checks listed in §S12; exact counts and oldest ages for `admin_sm_queue_counts`, like the Phase 1 queue-count check, are not yet tested (a follow-up; today only staff-only access to it is). The other follow-up tests are listed there too.
- **Phase 4:** the rules, grants, unanswered-question bounds, matching examples and journeys listed in §F8.
- **Phase 6:** the blog rules, status moves, access matrix, bucket, shared marks fixture, Worker and journeys listed in §B11, including the headless `wrangler dev` release gate for the website Worker.
- **Phase 7:** the Help access matrix, limits, text rules, state changes, deletion and email recheck, the matching table on both copies of `match.ts`, and the Help journeys in both apps (PRD §H10, ARCHITECTURE §H8).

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
| 8. Phase 2, Where To Buy | outlet tables, the two public search functions, staff outlet functions, the 11 shops as drafts (**built**) | website `/where` page in `apps/website` (**built**, released with §11.4) | Outlets section (**built**) | §W8 |
| 9. Phase 3, supermarket orders and distributor earnings | `sm_*` and payout tables, money functions, six distributor emails, `invoice-pdf` supermarket kind (**built**) | My supermarkets, Payouts, payout account (**built**) | Supermarkets section, distributor Supermarkets tab, home tiles (**built**) | §S13 |
| 10. Phase 4, For distributors, For supermarkets and Ask Charis | `website_answers`, its history, `unanswered_questions`, two `anon` and five admin functions, the 12 starting answers | `/distributors`, `/supermarkets`, header and footer links (website and portal), Ask Charis in `apps/website` | Website answers section | §F8 |
| 11. Phase 5, business records | the `br_*` tables, functions and reports, the private `records` bucket (database built in PR #54) | none | Business records (`/records/*`) and `get-record-file` (screens PR) | §R11 |
| 12. Phase 6, the Charis Blog | `blog_*` tables and history, staff and public functions, the public `blog-images` bucket (PR 1) | the website `/blog` pages, footer Blog behind the blog switch (website and portal) (PR 3), and the website Worker script (PR 4) | Blog section and My blog profile (PR 2) | §B2, §B10 |
| 13. Phase 7, Help in the admin and the portal | `help_*` tables and history, the eight functions, the `help_reply` email, the starting answers (PR 1) | the shared Help box, the admin's Help answers section, the Help button in both apps (PR 2) | the pgTAP, Vitest and Playwright checks in PRD §H10 | PRD Part H |

Within stage 1, staff sign-in was built in two parts, basic first; the second factor and the lead developer's functions followed, before the hosted proof below (§5.4).

The trigger and functions that write to the `auth` schema are proved first, in stage 1, on the local stack and on a throwaway hosted project with no real data. `check:auth` and the whole chain from an invoice row through the webhook, Vault and `invoice-pdf` (₦ and Nunito included) to a ready PDF, and `get-receipt`, are proved there too, with made-up data. The full chain is run again there at the end of stage 4.

**Tried locally before building, 30 November 2026** (throwaway code and data, since removed; Supabase CLI 3.1.0, Auth v2.197.0, Postgres 17): the `postgres` role can create the `auth.users` trigger and change the `auth` rows §5.1 needs; the trigger, session check, sign-in clearing, ban, second-factor removal and the email change (new address, same address, Google-only login) work; a held sign-in code does survive a ban, and clearing stops it; `aal2` appears only after the code; current password is enforced; receipts can be inserted only in the own folder, and SQL deletion of files is refused; Vault works, and a missing or bad webhook address does not fail the transaction; deleting the Auth user leaves the business row. Each protection was also removed in turn to see the check fail; the exception is clearing the token columns, which is kept although deleting `one_time_tokens` was enough. **Not tried:** hosted Supabase, Edge Functions and the PDF, Google itself, concurrency. Not launch evidence; stage 1 repeats it as permanent tests.

---

## 14. Decisions

Phase 2 (Where To Buy) decisions of 3 and 4 December 2026 are in §W10 and PRD §W11. Phase 3 (supermarket orders and distributor earnings) decisions of 4 and 5 December 2026 are in §S15 and PRD §S11. Phase 5 (business records) decisions of 6 December 2026 are in §R13 and PRD §R11. Phase 6 (the Charis Blog) decisions of 6 December 2026 (D1 to D7, including the owner's yes to the website Worker script) and the builder's choices are in §B12 and PRD §B11. Phase 7 (Help in the admin and the portal) choices of 13 December 2026 are in PRD §H11.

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
| Phase 3 follow-ups (owner, 5 December 2026): a payout email names the method used (bank transfer, cash or cheque) and shows the last four digits of the account only for a bank transfer, in the recorded, corrected and voided emails | §S11, §S15 |
| Phase 3 follow-ups (owner, 5 December 2026): a payout account the distributor is typing survives a password reset, never kept on the server before Save, and cleared once saved or abandoned | §S6.5, §S15 |
| Phase 3 follow-ups (owner, 5 December 2026): staff void a whole payout with a reason; it stays listed as voided with its reason for staff and the distributor, its shares become due again, and a closed or unlinked distributor's shares stay forfeited | §S6.5, §S15 |
| Phase 3 follow-ups (owner, 5 December 2026): a payout correction that would leave no share is refused on screen and in the database, pointing staff to Void | §S6.5, §S15 |
| Phase 3 follow-ups (owner, 5 December 2026): closing or unlinking a distributor, or writing an order off, sends no email about forfeited shares | §S11, §S15 |
| Phase 3 follow-ups (owner, 5 December 2026): a held return adjustment can be marked "Settled by hand" by staff with a note; it is then no longer owed | §S5, §S6.5, §S15 |

**Decided by the project owner, 6 December 2026** (answering the review of PR #39):

| Decision | Where |
|---|---|
| Void needs a reason and the tick "{distributor name} did not receive this money". This covers money that never went out, and money that went to someone else. In both cases their shares become due again. If the money went to someone else, staff recover it outside the app. Money the distributor did receive cannot be voided (the round 2 answer, which replaces the round 1 wording; revised below, 6 December 2026: money the distributor did receive is now voided with "got this money") | §S6.5, §S15 |
| (Revised below, 6 December 2026: settlements can now be undone.) "Settled by hand" cannot be undone. An order with a settlement can never be made owed again: voiding or correcting a payout that covers it, and voiding one of its returns, are refused, with a plain message beside the action | §S6.5, §S15 |
| A payout account the distributor is typing is saved as they type, on that device, for at most 1 hour from when typing started, and cleared on Save, Go back and sign-out | §S6.5, §S15 |
| The payout voided email is neutral: "Charis withdrew the payout of ₦X {method}, dated {date}. See Payouts in your account for the reason." | §S11, §S15 |
| Where To Buy shows no shop contact details: the public search no longer returns a shop's phone, WhatsApp, email or website, and the card shows only the name, type, address, products and Get directions. Staff keep the details in the admin, marked staff only (owner, 6 December 2026: "in Where To Buy page we should not put the phone numbers of the supermarkets.. I don't think they would want there numbers out", then "All contact details"; the owner approved updating the docs) | PRD §W5.5 and FR-21, DESIGN §W2.5 and §W3.2, §W3.1 and §W4 |

**Decided by the project owner, 6 December 2026** (payout records: "make sure no time the records show to the distributor we owe them when we dont.. we need to be able to edit records when we need to."). These revise the Void tick and "cannot be undone" rows above.

| Decision | Where |
|---|---|
| Void, then choose. Voiding a payout record needs a reason, and staff choose what happens to its shares: "{name} did not get this money": the shares become due again; or "{name} got this money; the record was wrong": the payout record is removed, and its shares stay settled, so the distributor never sees them as owed. This choice replaces the single tick | §S6.5, §S15 |
| Settled outside the site, with undo. Staff can mark any share "Settled outside the site" with a note (a due share or a held negative adjustment, the earlier "Settled by hand"). A settled share never shows as "Due to you", and it drops out of payouts and the admin due tiles. Staff can undo any settlement with a reason, which removes the lock settlements put on voiding or correcting a payout and voiding a return. Every change is kept in the history, and settlement rows are never deleted | §S4.3, §S5, §S6.5, §S7, §S15 |

**Decided by the project owner, 6 December 2026** (Phase 4: "make this phase 4 and create the prd and design and mockups", then "Accept all suggestions" and "we need to start building"):

| Decision | Where |
|---|---|
| Phase 4 adds a For distributors page (`/distributors`), a For supermarkets page (`/supermarkets`) and Ask Charis, a free question box on every website page whose answers staff keep in the database; no AI service, no running cost; never prices, shop contact details or private data | PRD Part F, ARCHITECTURE Part F |
| Every Proposed answer in the PRD §F12 is accepted, as answered again after the review: distributors earn on a supermarket only after Charis links the branch; anyone can be a distributor, once Charis approves them, as long as they order and pay or introduce a supermarket; the Supermarkets page says "we agree payment terms"; unanswered questions kept 90 days, with a notice to visitors in the box. Then: lead time stays at least 7 days (owner, 6 December 2026, "Keep 7 days", keeping the rule decided 30 November); the header menu and the footer's Company column gain Distributors and Supermarkets, with no sign-in link in the menu ("it should be distributor and supermarkets there thats it"); the For distributors questions are live from the answers ("Live from answers"); the 12 starting answers are loaded now and checked by the owner before launch; the new styles are approved; later the same day: Who can apply gains the approval step ("Add the approval step"); every Become a distributor inside Ask Charis goes to the For distributors page, except on that page, where it goes to the register page (the team's addition, to avoid a link to the same page, then confirmed by the owner: "Yes, sign-up on that page"); the price answer adds a supermarket line and the Contact us about stocking Charis button ("Add a supermarket line"); website answers refuse prices but allow quantities ("No: block prices, allow quantities"); a scripted flood of unanswered questions is accepted ("Accept it"); with seven menu items the phone menu shows below 1025px ("Phone menu below 1025px"), and the full menu is measured in PR 1 with the owner choosing from screenshots if it doesn't fit ("Measure first, then ask", later superseded by the team's fallback: the phone menu up to the narrowest width that fits, screenshots on PR 1); the portal's top strip keeps today's links ("Leave them out"); registering is free, and a distributor who buys and resells becomes active after the first paid order, while one who only introduces supermarkets earns once approved ("free to register but you only get activated after you make and pay for an order", then "Only for buy-and-resell"; wording only, no new status); in website answers a number of 100 or more followed by per or each is a price ("Block only 100 or more"); the 90-day line stays as worded (the team later added "clearly" and "about"), with old texts deleted at the next question or staff visit ("Keep wording, accept"); earnings are only on new orders taken after a branch is linked; later, under the owner's "keep going on until it merges.. answer all your own questions", the team chose the remaining points, listed as the team's in PRD §F11 | PRD §F11, §F12 |
| Website look: new pages are built from the site's own components on Home, Our Products and About Us, responsive, with generous space between blocks; only pictures, buttons and design-like text animate, never plain text | DESIGN §F1, §F2.1a |
| Phase 4 is built in three pull requests (pages; answers and admin; Ask Charis), each merged when the five-reviewer review agrees and CI is green | §F8 |

**Facts only Charis can supply before launch** (no figure is assumed anywhere): the actual prices, minimums and steps; the delivery charges and which places are covered; the legal name, RC number and registered address (the phone, email, refund policy and how long personal data is kept are in `docs/TERMS.md`, owner, 6 December 2026, and a lawyer should check those terms before distributors register); the bank account; the names in the §11.1 gates; and Charis's approval of the terms text, the three Phase 4 answer texts (how long approval takes, a billing answer and a returns answer, or the owner confirms launching without them, §F9); and the distributor terms, including the supermarket earnings rules (when earnings are due, and that unpaid earnings are lost if a branch is unlinked or an account closed, PRD §S6.6), added before any distributor is invited (§F9).

**Supplied so far (from Charis, passed on by the owner on 13 December 2026):** the seller on every invoice and receipt is **Pisonville Resources Ltd**, RC **1184148**, address **Rumudara, Port Harcourt** (no street or number, for security: owner, 13 December 2026), TIN **2523326975652** (as on its TaxPro Max page, 7 December 2026); Charis Foods is its brand. Staff enter these in admin Settings on production at launch (Seller legal name, RC number, Seller address, Charis TIN; `settings.seller_legal_name`, `seller_rc_number`, `seller_address`, `charis_tin`), and each new invoice snapshots them. LinkedIn: https://www.linkedin.com/company/charisfoodng/, linked from the website footer.

---

## Part W: Where To Buy

Covers the website's Where To Buy page (`/where`) and the staff admin's Outlets section. Built as Phase 2. Its sections are numbered §W1, §W2 and so on; a § number with no letter is a core section of this document.

**Status:** Draft v8, 6 December 2026. v8: `/where` opens in the About Us style, with the title, lead line and search on the left and a ringed photo on the right, in place of the cream hero (owner, 6 December 2026, DESIGN §W2.1). v7: the public search returns no shop contact details and the card shows none (owner, 6 December 2026; migration `20261206000200_where_to_buy_no_contacts.sql`). Step 1 (database) built in PR #23; step 2 (admin Outlets screens) built in PR #24; step 3 (website page, now in `apps/website`, with its browser tests) built. v6: the public website moved into this repo as `apps/website` (owner, 5 December 2026); its tests run in CI with no credential. v5: the step 3 rows of §W9 applied to `docs/ARCHITECTURE.md` v18, and the owner's decisions of 5 December 2026. v4 records PR #24's changes: `outlet_town_live` and the town-correction rule, `move_outlet_type`, the hide-reason list, name locks and the duplicate-confirmation rule. v2 applied the five-reviewer review of PR #21 and the owner's decisions of 4 December 2026 (§W10); v3 applies the second review and the owner's later answers that day (distributor links and closing, switched-off products, email and website on the card).

The core sections describe the platform; §W9 lists what this part added to them, and marks which additions were applied with the database (step 1), the admin screens (step 2) and the website (step 3). All are in place.

The public website's **Where To Buy** page (`foodsfromcharis.com/where`) stops listing 11 shops typed into its code. Instead it searches the shops ("outlets") that admins publish in the staff admin. Publishing, editing or hiding a shop shows on the website within 5 minutes (**Decision**, §W10), with no code change or redeploy.

### W1. How the parts connect

```mermaid
flowchart LR
  SHOPPER(["Shopper<br/>phone / desktop"]) --> WHERE["foodsfromcharis.com/where<br/>apps/website"]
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
  DB->>DB: §W4.1 publish rules · status = published · event
  S->>W: types "PH"
  W->>DB: GET rpc/outlet_places?q=ph (suggestions)
  W->>DB: GET rpc/search_outlets?state=rivers&town=port-harcourt
  DB-->>W: published outlets, public fields, sorted by area then name
  W-->>S: cards: call · get directions · usually stocks
```

### W2. What changes where

| Part | Change |
|---|---|
| `apps/website` (this repo; until 5 December 2026 the separate `charis-website` repo) | `/where` keeps its route and the site header. Its cream hero is replaced by the About Us style top: title, lead line and search card on the left, the ringed `LadyWithABaby.jpg` (a smaller copy of the site's `LadyWithABaby.png`) photo on the right (owner, 6 December 2026: "it should look like about us", "we should have an image like the others in phase 4"; DESIGN §W2.1). The hard-coded `Distributor` cards are replaced by a search box, place chips, filters and cards read from the two public functions with plain `fetch` (no new library). Two build variables, `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the publishable key, public by design), checked at build time (§W8.1). The old list is removed in the same release |
| `apps/admin` | New `src/outlets/` with the routes in §W6 and an **Outlets** group in the side nav |
| `supabase/migrations` | `20261204000100` for the tables, grants, functions and the `close_distributor` change below, with its pgTAP tests. `20261204000200`, data only, loads today's 11 shops as drafts (§W3.2). `20261204000300` to `20261204000500` add the admin step's changes (PR #24): neighbourhood suggestions, `move_outlet_type`, hide reasons, name locks, the duplicate confirmation rule and `outlet_town_live` |
| `apps/portal` | No change |
| `packages/shared` | `lib/database.types.ts` is regenerated after the migration (§4.3). Where To Buy adds no shared code. The website copies the card styles from DESIGN.md |
| `tests/e2e/website/` (this repo) | The website journeys (§W7), run by Playwright against `apps/website` (§W7.1) |

### W3. Data

| Table | Columns |
|---|---|
| `outlet_towns` | `id`, `state` (must be a state in `locations`), `name`, `slug` (unique per state; follows the name, and the state can be corrected, until a shop in the town has been on the website; fixed after that, AC-28.1), `aliases text[]` (e.g. `PH`, `PHC`), `active`, `version`, timestamps |
| `outlet_town_live` | `town_id` (primary key), `at`: a town whose shop has been on the website. Added by a trigger when an outlet is published there and never removed; kept apart from `outlet_towns` so two first publishes in one town do not lock each other (PR #24). Staff read it; nothing writes it from the browser |
| `outlet_types` | `id`, `name` (unique), `slug` (unique, set at creation, never changed), `sort_order`, `retired`, `version` |
| `outlets` | `id` (chosen by the client on create, §W5), `name`, `branch_label`, `type_id`, `description` (≤ 120), `town_id`, `area`, `address`, `phone_e164`, `whatsapp_e164`, `email`, `web_url`, `status` (`draft` / `published` / `hidden`), `hidden_reason`, `distributor_id` (nullable), `internal_note`, `published_at`, `ever_published`, `version`, timestamps |
| `outlet_products` | `outlet_id`, `product_id` (Phase 1 `products`), primary key on both |
| `outlet_events` | append-only: `id`, `outlet_id` (not a foreign key, so events outlive a deleted draft), `type` (`created`, `edited`, `published`, `hidden`, `deleted`, `linked`, `unlinked`), `actor_id`, `at`, `changes jsonb` (field: old, new; for `deleted`, every last value), `reason`, `confirmed_not_duplicate` |

**State slugs** are derived from the fixed state names in `locations` (lower case, spaces to hyphens: `rivers`, `akwa-ibom`, `fct`) and never change.

#### W3.1 Rules every row keeps

Table `check` constraints hold whatever writes the row, including the data migration:

- `phone_e164` and `whatsapp_e164` match `^\+234[1-9][0-9]{9}$`; `description` ≤ 120; `email` is a plain address (one `@`, a dot in the domain, ≤ 254); `web_url` starts with `https://`, has a host, ≤ 300; names, branch labels, area and address are trimmed and ≤ 160 / 80 / 80 / 300.
- A published outlet has a non-blank name, type, town and address, and an address with no map code (§W4.1). A **map code** is a Google plus code: 4 to 8 characters from `23456789CFGHJMPQRVWX`, a `+`, then 2 or 3 more (`[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3}`, case-insensitive, anywhere in the address). An ordinary "+" such as "Km 4+200" is not one.
- `ever_published` is true once an outlet has been published, and never goes back.

The checks that need other rows (the town is active, the type is not retired, the duplicate rule, a newly linked account is approved) are made by the functions (§W5).

- **Why towns are not `locations`.** Shoppers search by town, and a town does not match one LGA: shops people call "Port Harcourt" sit in both Port Harcourt and Obio/Akpor LGAs. `outlet_towns` is the list shoppers search; its state is checked against `locations` so spellings stay the same as the portal's. Town names repeat across states (Surulere in Lagos and Oyo), so a town is always addressed by state and town together.
- **No map positions (Decision).** Directions open a map search for the shop's name and written address, so an address containing a map code such as `RXF5+FVR` cannot be published (§W4.1).
- **Phones** are stored as `+234…`; only the admin shows them, as `0806 917 5834`. The website shows no shop contact details (owner, 6 December 2026).
- **Products (Decision, 4 Dec 2026).** Admins decide by hand which Charis products each shop usually sells: any product in `products` can be ticked. There is no separate "sold to the public" setting. The public functions show only products that are currently `active`; a tick on a switched-off product is kept and shows again when the product is switched back on (**Decision**, 4 Dec 2026).
- **Linked distributors (Decision, 4 Dec 2026).** The link (`distributor_id`) lets admins see which shops are Charis distributors. Staff can link a shop to a distributor at any time, as long as that account is **approved** (not pending, declined or closed), and remove the link at any time. A distributor's portal profile is never copied or shown: linking fills only the business name, and only if the field is empty. Their contact name, phone, email and delivery address belong to the account (Phase 1 privacy notice) and are never copied. When an account is closed, staff choose whether its linked shops are hidden or left up (§W5).

```mermaid
erDiagram
  OUTLET_TOWNS ||--o{ OUTLETS : "located in"
  OUTLET_TYPES ||--o{ OUTLETS : "kind of"
  OUTLETS ||--o{ OUTLET_PRODUCTS : "usually stocks"
  PRODUCTS ||--o{ OUTLET_PRODUCTS : "listed as"
  OUTLETS ||--o{ OUTLET_EVENTS : "history"
  DISTRIBUTORS |o--o{ OUTLETS : "may be linked"
```

#### W3.2 The data migration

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

### W4. Access

- **Signed out (the website) reads nothing directly.** `anon` gets no table or view grant for any outlet table; it may only execute `search_outlets` and `outlet_places`. These are `security definer`, `stable`, read only, and return only: name, branch label, type, description, area, address, town, state and the names of ticked products that are `active`, for outlets that are **published**, in an **active** town. Drafts, hidden outlets, phone, WhatsApp, email, web address, `internal_note`, `hidden_reason`, `distributor_id`, versions and events never leave the database (contact details since 6 December 2026, owner: "in Where To Buy page we should not put the phone numbers of the supermarkets.. I don't think they would want there numbers out", then "All contact details").
- **Caching (Decision, 4 Dec 2026: within 5 minutes).** On success both public functions set `Cache-Control: public, max-age=300` through PostgREST's `response.headers`; an error is never cached, so "Try again" (AC-22.5) reaches the database. Before building the website on it, the header is proved on the local stack: a GET call returns it, and an error response does not (§W7). It is checked once more against production at release (§W8 step 7). They limit `q` to 60 characters and return at most 200 outlets, plus the true total so the page can say when a list is cut.
- **Load.** Expected traffic is small (one search per visitor, a few hundred a day at most). The functions run under `anon`'s statement timeout, which stays at Supabase's default and is one of `check:auth`'s recorded values. The website calls the Supabase project URL directly, so nothing can sit in front of it. If the Supabase usage email or slow portal and admin screens show the two calls being abused, the stop is a one-line migration that revokes `anon`'s execute on both functions: the lead developer writes and pushes it (minutes, the normal `db push`), the Where To Buy page then shows its "couldn't load shops" state with the Contact link (AC-22.5), and the rest of the platform is unaffected. Execute is granted back by another migration once the traffic stops. Nothing more is built in advance.
- **Admins** (the one staff role, §5.2) read outlets through `admin_outlet_list` and history through `admin_outlet_events` (both `security_invoker`, `where is_admin()`), read town and type history from `settings_history` as Phase 1 admins already do, and change the tables only through the functions in §W5. There is no outlet-specific role (**Decision**: every staff account can manage the list).
- `outlet_events` is append-only: no role has `update` or `delete` on it, and Phase 1's `private.keep_fixed` trigger refuses both. Its one exception is Phase 1's owner-only personal-data removal step (`charis.personal_data_removal` set by the `postgres` user, §7), so a private number typed in by mistake can be removed from history on request.
- Distributors get nothing from these tables.
- The §5.3 grants list gains the two `anon` functions and the admin functions, and the pgTAP grant check and `check:auth`'s recorded grants cover them (§W9). The §11.1 smoke check's "except reading `locations`" becomes "except reading `locations` and calling the two outlet search functions".

- `outlet_town_live`: staff read it (RLS `admin_read`); nothing writes it from the browser. The `mark_town_live` trigger adds a row when an outlet is published in a town, and no function removes one.

#### W4.1 Publish rules

One check, `public.outlet_problems(outlet)` (callable by staff, so the admin list can show it too), lists what stops an outlet being public, as codes. `publish_outlet` refuses while it lists anything, and so does `save_outlet` on a published outlet (an edit cannot take a live shop below the rules):

| Problem (code) | Words shown to staff |
|---|---|
| Name missing (`name_missing`) | "Add the business name." |
| Type missing (`type_missing`) | "Choose an outlet type." |
| Town missing (`town_missing`) | "Choose a town." |
| Street address missing (`address_missing`) | "Add the street address." |
| Address contains a map code, §W3.1 (`address_map_code`) | "The address has a map code in it. Type the address as you'd give it to a driver." |
| Town inactive (`town_inactive`) | "Port Harcourt is inactive. Choose an active town." |
| Type retired (`type_retired`) | "Open market is retired. Choose another type." |

The refusal (`publish_blocked`, with the codes) lists every problem, so the form can show them all (DESIGN §W3.2). A linked account's status is not a publish rule (**Decision**, 4 Dec 2026): staff may publish a shop at any time, even when its linked account has since been closed. The admin list notes "Linked account closed" on such a shop so nobody is surprised (§W6).

### W5. Functions

Same rules as §7: one transaction, lock first, check the caller after the locks, check `expected_version`, write `outlet_events`, return only what the caller may read.

**Lock order:** the caller's `admins` row (`for share`), then the distributor, then the outlet type, then the town, then the outlet. Outlet functions lock what the outlet points at `for share`: the linked distributor (old and new), the type (old and new) and the town (old and new), each pair in id order; `close_distributor` locks the distributor `for update`, `save_outlet_type` the type and `save_outlet_town` the town. So a town cannot be made inactive, or a type retired, while an outlet is being published or moved into it, and a link cannot be made to an account that is being closed.

**Repeats:** saves of the same outlet, town or type id take a transaction lock on that id first, so a double press or a resend waits for the first call and is then answered as a repeat; saves of the same name in the same town also wait for each other, so the duplicate rule cannot be raced. Town saves likewise wait on the same name in the same state, and type saves on the same name, so a second staff member adding the same name at the same moment is told it is taken (added in PR #24). As in §7.2, a stale `expected_version` changes nothing and returns the current state with who changed it last. The screen shows "Saved" only when the last change was the caller's **and** the fields and products sent equal the current row (a true repeat). Any other stale save is shown as stale, with the typed changes listed (§W6). In the same way, pressing Publish or Hide again after a lost answer is answered as done when the outlet already has that status and the last event is the caller's (for Hide, with the same reason); otherwise it is stale. A new outlet whose first save went through but whose answer was lost moves to the saved draft, keeping the later typed changes for the staff member to save (PR #24).

| Function | Caller | Does | PRD (phase 2) |
|---|---|---|---|
| `search_outlets(q, state, town, name, area, type, product)` | anyone | `state`, `town`, `area` and `type` are slugs, `product` a product id, `name` a shop name. Normalises `q` and `name` (case, spaces, `.` and `-`). `q` is matched in the order given under "How the functions answer" below; a `q` that only matches outlet names is answered as a name search, and the page writes it to the address as `name`. Returns the kind of match (`all`, `town`, `state`, `area`, `name`, `choose` or `none`), the outlets sorted by town, then state, then area, then name (no area last), so results that span towns are grouped by town, type and product counts for the filters, the total, and, when a recognised town has none but its state does, the state's outlets with `fallback = true`. Only published outlets in active towns are ever matched, by any branch | FR-20–23 |
| `outlet_places(q)` | anyone | With no `q`: towns and states with at least one published outlet, with counts, for the town list and the town chips. With `q` (2+ characters): those towns and states filtered by the same normalisation and other names as `search_outlets`, plus up to 3 matching areas with their counts and up to 3 published shop names that match, for suggestions | AC-20.4, AC-20.8, AC-20.10, AC-22.6 |
| `save_outlet(id, fields, product_ids, confirm_not_duplicate, expected_version)` | admin | Creates when no outlet has this `id` (the client chooses it, so a repeated create returns the same draft), otherwise updates. Checks formats (§W3.1). If another outlet in the same town has the same name and neither has a branch label, refuses unless `confirm_not_duplicate` is true, and records the confirmation in the event only when such a duplicate exists (PR #24). On a published outlet, also refuses anything `outlet_problems` lists. Records each changed field, old and new, in one event. `distributor_id` may be set or cleared on any save; a new link to an account that is not `approved` is refused ("Only approved distributors can be linked"), and linking and unlinking are recorded as `linked` / `unlinked` events. When a link is newly set and the name is empty, fills the distributor's business name only | FR-25 |
| `publish_outlet(id, expected_version)` | admin | Draft or hidden → published; sets `ever_published`. Refuses with the list from §W4.1. Does not re-run the duplicate rule (it was settled on save) | FR-26 |
| `hide_outlet(id, expected_version, reason)` | admin | Published → hidden; reason required, from the list in DESIGN §W3.2 or "Other" with text. The function refuses any other reason; Other is stored as "Other: <text>" so the history shows which was chosen (PR #24) | FR-26 |
| `delete_draft_outlet(id, expected_version)` | admin | Only if `ever_published` is false. Deletes the outlet and its products; writes a `deleted` event holding every last value. Its history stays | AC-26.5, AC-27.3 |
| `save_outlet_town(id, state, name, aliases, active, expected_version)` | admin | Name unique in its state. Until a shop in the town has been published (a row in `outlet_town_live`, added by a trigger on outlets and never removed), the slug follows the name and the state can be corrected; after that the slug and state are fixed. Refuses to deactivate a town with published outlets. Decided 4 Dec 2026 (§W10), PR #24 | FR-28 |
| `save_outlet_type(id, name, sort_order, retired, expected_version)` | admin | Add, rename, reorder, retire. A type is never deleted. Retiring is refused while a published outlet uses the type ("8 published outlets use Supermarket. Change their type or hide them first."), as for towns, so a live shop never has a retired type. A retired type is not offered for new outlets and cannot be published (§W4.1) | FR-28 |
| `move_outlet_type(id, expected_version, other_id, other_version)` | admin | Swaps the order of two types in one transaction (Move up / Move down). If either version is stale, neither moves and the answer is `stale`. Added in PR #24. | FR-28 |
| `close_distributor(…, hide_linked_outlets, shown_outlet_ids)` (Phase 1, extended) | admin | As today, with two new arguments, `hide_linked_outlets boolean default false` and `shown_outlet_ids uuid[] default null`. Postgres would add a second function rather than change the first, so the migration **drops** `public.close_distributor(uuid, int, text, text)`, creates the six-argument version, and repeats Phase 1's grants (execute for `authenticated` only, revoked from `public`, `anon` and `service_role`); `check:auth`'s recorded grants are updated to the new signature. Exactly one `close_distributor` then exists, and the live admin app's four-argument call still works through the defaults. Between the database push and the admin release (§W8 steps 4 and 5) no outlet can be linked yet, because links are made only in the new Outlets screens, so the default cannot leave a linked shop up unasked. The rules, after locking the distributor: (1) `shown_outlet_ids` null (the old four-argument call): no comparison is made and nothing is hidden; with `hide_linked_outlets` true and a null list the call is refused. (2) A list is sent (the new dialog sends one for both choices, empty if it listed none): it is compared, as a set, with the ids of the published outlets linked to the account at that moment; if they differ, nothing is closed and the current list is returned so the admin can choose again. (3) They match: with true, those outlets are hidden in the same transaction, each with the reason "Distributor account closed" and an event; with false, they stay up. The links themselves stay. Reopening changes nothing on the outlets. The admin close dialog lists the linked published outlets and asks (**Decision**, 4 Dec 2026) | PRD §W5.5 |
| `admin_outlets_linked_to(distributor_id)` | admin | `{ published, hidden_on_close }`: the published outlets linked to an account, for the close dialog, and those hidden by its closing, for the reopen dialog (**Decision**, 4 Dec 2026) | PRD §W5.5 |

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
- `search_outlets` answers with `kind`: `town` (`place`: state, town and slugs), `state`, `area` (`place`: `area`, `area_slug`, `towns`), `name`, `none`, `choose`, or `all`. `all` comes when no place is given at all (no `q`, `state`, `town`, `name` or `area`): every published shop in an active town, with the usual filters and counts (migration `20261205000400_search_all_shops.sql`; the page's first view, PRD AC-22.6). `choose` comes when the typed name is a town in more than one state (`place.same_name` true: "Which Surulere?"), or when the start of what was typed matches more than one town, state or neighbourhood with shops (`same_name` false: "Did you mean…?"), or when a place matches the start of the text and a published shop name contains it (Decision, 5 December 2026). `place.options` lists them, each with `kind`, names, slugs and `count`; after the places come up to 3 shops (`kind` `name`, `name`, and `count`: the shops the name search for that name would show), only when at least one place is listed. Shop names longer than the 60-character name search are left out, here and from the shop suggestions of `outlet_places`, so every shop offered can be opened.
- `outlet_places` answers `{ towns, states, areas, shops }`: `areas` (with `q` only) are up to 3 neighbourhoods with shops whose name starts with the text.

Staff screens also read `admin_outlet_towns` and `admin_outlet_types` (both `security_invoker`, `where is_admin()`), which add each town's and type's outlet counts.

### W6. Admin screens

| Route | Screen (canvas) |
|---|---|
| `/outlets` | List with status tabs and counts, search, state, town and type filters, "Missing: …" on drafts (publish blockers only), the hide reason under hidden outlets, "Linked account closed" where it applies, last changed (date and person), the branch label, or the address when there is none, under the name, "View on website" (AdminOutlets, AdminPhone) |
| `/outlets/new`, `/outlets/:id` | Form with a live preview of the public card. Draft: Save draft, Save and publish, Delete draft (never-published only, with a confirm). Published: Save changes, Hide from website with a reason. Hidden: Save changes, Publish on website. History tab (AdminForm, AdminHistory). Buttons are disabled while a call is in flight (§4.4) |
| `/outlets/towns`, `/outlets/types` | Towns with other names; outlet types (AdminTowns) |
| `/distributors/:id` (Phase 1) | The Close dialog gains, when the account has linked published outlets: "Shops on Where To Buy linked to this account: …" and a choice, "Hide these shops" or "Leave them on the website" (no default; one must be chosen) |

A stale save is shown as "Changed by … at …, reload", with the typed changes listed so they aren't lost (§7.2's pattern).

### W7. Tests

`tests/README.md` gains the table below, as for Phase 1 (§12). Every Phase 2 acceptance criterion maps to a check:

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
| 21.5, 21.6 | pgTAP: a public search returns no phone, WhatsApp, email or website; website: a shop with all four saved shows none of them, only Get directions; admin: the preview shows none (21.6 withdrawn) |
| 21.7 | website: directions link opens a new tab, name with "&" encoded |
| 21.8 | website at 375px: `scrollWidth <= clientWidth` on the page, every link and button 44px or taller, chips wrap |
| 22.1–22.3 | website: town fallback; nothing in town or state; not found |
| 22.4 | website: placeholder cards while loading (slowed response) |
| 22.5 | website: database stopped shows the error state, rest of page works; cache test: errors carry no cache header |
| 22.6 | website: all shops on first view, town list with counts |
| 23.1 | pgTAP: any product can be ticked; a switched-off product's name, filter chip and count are not returned, `product=<its id>` finds no shop, and all return when it is switched on |
| 23.2, 23.3 | website: "Usually stocks" label; no line when nothing is ticked |
| 24.1–24.5 | admin: filters, search, status counts, branch or address under the name, Missing shows blockers only, hide reason under hidden, "Linked account closed" shown for a closed linked account (also on a hidden shop) and not after reopening or unlinking, View on website, phone layout |
| 25.1–25.5 | admin: field errors kept beside fields, draft saved incomplete, duplicate refused then confirmed, preview, history entry with old and new values; pgTAP boundaries: description 120 accepted and 121 refused, phone and WhatsApp formats, email format, `web_url` with `http://` or `javascript:` refused |
| 25.6, 25.8 | pgTAP: stale save refused; own true repeat returns "saved"; own stale save with different content is stale; same create `id` twice gives one draft; admin: double press on Save draft |
| 25.7 | pgTAP: a linked distributor gains no access to outlet tables; linking copies the business name only; linking a pending, declined or closed account refused, linking an approved one allowed, unlinking always allowed |
| 26.1, 26.4 | pgTAP: each §W4.1 problem refused on publish and on saving a published outlet; "Km 4+200" accepted |
| 26.2 | admin: hide reasons, Other needs text; pgTAP: hide of a draft or hidden outlet refused, reason required |
| 26.6 | pgTAP: hidden → published runs the §W4.1 checks; publish of an already-published outlet changes nothing; admin: Publish on website on a hidden outlet |
| 26.3 | website: publish then view, and hide then view, each in a fresh browser context |
| 26.5 | pgTAP: delete refused for published or hidden; a draft's delete keeps history; admin: Delete draft with confirm |
| 27.1–27.3 | pgTAP: every event type written; update and delete refused as `anon`, `authenticated` (admin and distributor) and as `postgres` without the setting; allowed only as `postgres` with `charis.personal_data_removal` on; admin: History tab |
| 27.4 | pgTAP: town and type changes land in `settings_history` |
| 28.1–28.3 | pgTAP and admin: add, rename (slug kept once a shop has been on the website; slug and state corrected before that), other names, deactivate refused while in use, unused towns not suggested |
| 28.4, 28.5 | data migration: starting types; pgTAP: retire refused while a published outlet uses the type, retired type not offered or publishable |
| PRD §W5.5 closing | pgTAP: exactly one `close_distributor` exists, with Phase 1's grants; the four-argument named call on an account with a linked published shop closes it and hides nothing; true with a null list refused; true with the matching list hides them; false with the matching list leaves them; true or false with a stale list (a shop published or unlinked since) closes nothing and returns the current list; admin: the close dialog's choice |

Also:
- **Concurrency** (added to §12's list): deactivate a town against publishing into it and against moving an outlet into it (the town change waits, then is refused); retire a type against publishing with it (same); two saves on one outlet (the second is stale); close a distributor against linking an outlet to it (the link waits, then is refused).
- **Cache:** on the local stack, a GET to each public function returns `Cache-Control: public, max-age=300`, and an error response does not.
- **Data migration:** loads 11 drafts in Port Harcourt; exactly 9 pass the publish rules and the 2 map-code addresses are refused.

#### W7.1 Where the website tests run

The public website is part of this repo as `apps/website` (owner, 5 December 2026; §11.4). Its journeys live under `tests/e2e/website/` as two Playwright projects, `website-desktop` and `website-phone`, served by `vite preview apps/website` on port 4175 against the local stack, like the portal and the admin. Run them with `npm run test:website` (it builds the apps first, and uses one worker because the tests change shared data). In CI they are two more jobs in the browser matrix, with no credential needed.

### W8. Build and release order

| Step | What |
|---|---|
| 1 | Migration, grants, functions and pgTAP tests (local); prove the cache header (§W7) |
| 2 | Admin Outlets screens and their Playwright tests (local) |
| 3 | Website `/where` against the local stack in `apps/website` (`npm run dev:website`); website Playwright tests (§W7.1) |
| 4 | After Phase 1's production project exists (§11.1): `supabase db push` |
| 5 | Release the admin app through Phase 1's release flow, so the Outlets screens are live. Before this, the owner accepts or changes each built difference in DESIGN §W6.1 (S2-1 onwards) |
| 6 | Admins check the 11 imported shops in production, tick products and publish the nine that pass. Until step 7 the website still shows the old hard-coded list, so "View on website" does not yet show the change; check with the gate instead. **Gate:** `outlet_places` in production returns Port Harcourt with 9 outlets |
| 7 | Release `apps/website` as the website (§11.4; this is §11.1 launch step 9), with both website browser jobs passing in CI on the commit released and the two build variables set; check `/where` at 375 px and desktop against production. Read the real response header once (`curl -i` on `rpc/outlet_places`: `Cache-Control: public, max-age=300`; a bad argument: no such header), and hide then re-publish one outlet to see each change within 5 minutes |
| 8 | Extend the uptime check (§W8.2) and run `check:auth` |

Phase 2 needs the production database, so it cannot go live before Phase 1's launch. It can be built at any time before then.

**Rollback.** A bad migration is fixed forward with a new migration, as in Phase 1. A bad website release is undone by rolling the website Worker back to its previous version, or, before §11.4's step 7, by pointing the domain back to the old `charis-website` build on Vercel.

#### W8.1 Website configuration

| Variable | Source | Local | Production | If missing |
|---|---|---|---|---|
| `VITE_SUPABASE_URL` | the website Worker's build settings | `.env.local` (shared with the other apps) | the production project's `https://` URL | the build stops |
| `VITE_SUPABASE_ANON_KEY` | the website Worker's build settings | `.env.local` | production publishable key | the build stops |

The website's `vite.config.ts` runs the same check as the other apps: the build stops unless both are set, the key is a publishable key and, outside this computer, the URL starts with `https://`.

#### W8.2 Noticing problems

An empty Where To Buy page looks like a normal "no shops" state, so the uptime check (§11.1, "When something breaks") gains one keyword check: `outlet_places` in production must return at least one place. It emails the uptime owner and cover. Phase 1's failure table gains a row: "Where To Buy empty or failing | website shows no shops or the error state | uptime keyword check | check the last outlet changes and grants; republish or fix forward". After a database restore, admins re-check published and hidden outlets, since changes after the backup are lost.

### W9. Additions to the main architecture

When Phase 2 is built, these go into `docs/ARCHITECTURE.md` (and the files named) in the same pull request.

| Section | Addition | Applied |
|---|---|---|
| Intro | A line saying Phase 2 adds the website's Where To Buy page, reading the same database (this file) | step 1 |
| §2 System context | The diagram below; "How the sites connect" notes the website's Where To Buy page | step 1 (the "How the sites connect" line); step 3 (the diagram; applied in `docs/ARCHITECTURE.md` v18) |
| §3 Repository layout | Part W (Where To Buy); `apps/admin/src/outlets/`; `tests/e2e/website/` | step 1 |
| §4.2 Staff admin | The routes in §W6 | step 2 (applied) |
| §5.1 Closing | `close_distributor` gains `hide_linked_outlets`; the close dialog asks (§W5, §W6) | step 1 |
| §5.3 Access rules | One row for the five outlet tables (§W4); `anon` may also execute `search_outlets` and `outlet_places`; `outlet_events` append-only | step 1 |
| §6.1 Tables | The tables in §W3, and `outlet_towns` and `outlet_types` in the `settings_history` trigger list | step 1 |
| §7 Functions | The functions in §W5 | step 1 |
| §7 Removing personal data | Also check `outlets` (contact fields of a shop the person runs) and `outlet_events.changes` | step 1 |
| §7.2 Concurrency and repeats | The lock order in §W5 | step 1 |
| §8 Backups | The post-restore re-check of outlets (§W8.2) | step 1 |
| §11.1 Launch | Step 3 uptime check gains the keyword check (§W8.2); step 7's anonymous-call check also allows the two outlet search functions; the failure table gains the Where To Buy row and the abuse stop (§W4); the config table gains §W8.1, (no CI credential is needed any more: the website moved into this repo, owner, 5 December 2026) | step 1 (grants, smoke check, failure row, concurrency); step 3 (uptime keyword, website tests) (applied in `docs/ARCHITECTURE.md` v18 with the owner's approval of 5 December 2026) |
| §11.1 `check:auth` | Its recorded grants gain the two `anon` functions and the admin functions; its recorded settings include `anon`'s statement timeout | step 1 |
| §12 Testing | The grant matrix and "every table in §6.1 appears in §5.3" check cover the outlet tables; the concurrency list gains §W7's cases; `tests/README.md` gains the Phase 2 AC map; the `website-desktop` and `website-phone` browser jobs (§W7.1) | step 1 (grant matrix, §6.1/§5.3 check, concurrency, AC map); step 2 (admin journeys); step 3 (browser job and website journeys) (applied in `docs/ARCHITECTURE.md` v18 with the owner's approval of 5 December 2026) |
| §13 Build order | Stage 8, Phase 2 (§W8 here) | step 1 |
| §14 Decisions | The table in §W10 | step 1 |
| `CLAUDE.md` | "Read first" points to Part W (Where To Buy) | step 1 |

System context with Phase 2:

```mermaid
flowchart LR
  subgraph Platform["charis-platform repo"]
    WEB["Public website<br/>foodsfromcharis.com<br/>apps/website (Vite + TS)"]
    WHERE["/where · Where To Buy"]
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

### W10. Decisions

Decided by the project owner, 3 and 4 December 2026:

| Decision | Where |
|---|---|
| Every staff account (admin) can add, edit, publish and hide outlets, towns and outlet types; no separate role | §W4 |
| Shops can be listed without asking them first | §W3 |
| Each outlet shows the Charis products it usually stocks, with a filter | §W3, §W5 |
| Results are sorted by area, then name | §W5 |
| No map positions; directions use the written address | §W3 |
| Admins check listings are still correct; no automatic reminders | PRD §W9 |
| All Phase 2 documents live in Part W (Where To Buy) | this file |
| **4 Dec 2026, D1:** admins tick, shop by shop, any Charis product the shop sells; there is no "sold to the public" product setting | §W3 |
| **4 Dec 2026, D2:** one staff member can publish alone | §W5 |
| **4 Dec 2026, D2:** only drafts never published can be deleted, and their history is kept | §W5 |
| **4 Dec 2026, D2:** website changes show within 5 minutes | §W4 |
| **4 Dec 2026, D2:** shoppers can also search by shop name | §W5 |
| **4 Dec 2026, D2:** starting outlet types are Supermarket, Grocery store, Charis distributor, Pharmacy, Open market, Other | §W3.2 |
| **4 Dec 2026, D3:** the page goes live with the nine shops that pass; the two with map-code addresses stay drafts until real addresses are found | §W3.2, §W8 |
| **4 Dec 2026, D4 (as revised by the owner the same day):** when a distributor's account is closed, staff choose whether its linked shops are hidden or left on the website; nothing happens on its own, and reopening changes nothing | §W5, §W6 |
| **4 Dec 2026:** staff can link a shop to a distributor at any time, only if the account is approved, and remove the link at any time | §W3, §W5 |
| **4 Dec 2026:** staff can publish a shop at any time, even when its linked account has been closed | §W4.1 |
| **4 Dec 2026:** a switched-off product is not shown on shops while it is off; the tick is kept | §W3, §W4 |
| **4 Dec 2026:** a shop's email and website show on its public card | §W4; DESIGN §W2.5 |
| **4 Dec 2026:** search also matches neighbourhoods | §W5 |
| **4 Dec 2026:** the reopen dialog lists shops hidden by the close, with Publish on website | §W5; DESIGN §W3.4a |
| **4 Dec 2026:** a town name in two states asks "Which Surulere?" | §W5; DESIGN §W2.6 |
| **4 Dec 2026** (owner's reply: "decide for number 2"; read as delegated to the lead, who chose option b; the owner confirmed b): a town's slug and state can be corrected until a shop there has been on the website, then both are fixed | §W3, §W5; PRD AC-28.1 |
| **5 Dec 2026** (owner's answer: "do all this and merge"): shops whose name contains the typed text are listed after the places in "Did you mean…?", so Search finds a shop whose name starts like a place | §W5, §W7 row 20.9; DESIGN states table |

---

## Part S: Supermarkets and distributor earnings

Covers the staff admin's Supermarkets section and the distributor portal's My supermarkets and Payouts. Built as Phase 3. Its sections are numbered §S1, §S2 and so on; a § number with no letter is a core section of this document.

**Status:** Draft v17, 6 December 2026 (v17: the supermarket's order number (LPO), a receipt rendered on request once an invoice is paid in full, and Charis's TIN, owner, 6 December 2026: `sm_orders.lpo_number`, `sm_invoices.lpo_number` and `charis_tin`, `set_sm_lpo_number`, `create_sm_order`'s defaulted `lpo_number`, the `receipt` action of `invoice-pdf`, `can_read_sm_receipt` and `sm_receipt_for_pdf`, the LPO cause of `admin_sm_stale_copies`, §S2, §S4.2, §S6.1, §S8, §S15; v16: the supermarket money fixes, owner, 6 December 2026: `create_sm_order` checks the prices, distributor and branch version the screen showed; a size with no ordering unit or pack size is refused; the distributor reason only when the order has a distributor; `payout_lines.reason`; restores give back only the confirmed orders with typed parts; attempt keys per exact request; the two new admin views, §S1, §S4 to §S8, §S10; v15: the "branch linked" and "money due" emails, the money-due figure as the net, and `my_voided_payouts.settled_kobo`, owner, 6 December 2026, §S7, §S11, §S15). Built (PR #27); v14 records the owner's yes of 6 December 2026 to the invoice PDF and statement review fixes (out-of-date copies, re-making a lost PDF, the shared 5-minute PDF rule, the PDF contents, the file map entry for `invoice-pdf`, §S2, §S6.1, §S11, §S12; and the payout phone numbers in the §S14 removal row); v13 records the owner's decisions of 6 December 2026 that the records never show a distributor money as owed when it is not, and that staff can edit them: Void with a choice of "did not get this money" or "got this money; the record was wrong", "Settled outside the site" for any share or held adjustment, and undo of a settlement (§S4.3, §S5, §S6.5, §S7, §S15); v12 records the owner's answer of 6 December 2026 on review round 2 (the Void tick is "{name} did not receive this money"), the correction's order locks and version bump, and more builder choices in §S15; v11 records the owner's answers of 6 December 2026 on the review of PR #39 (void only when the money did not go out, Settled by hand blocks voids and cannot be undone, the typed payout account kept for 1 hour on the device, a neutral void email) and moves the builder's own choices to the choices list in §S15; v10 adds the owner's follow-up decisions of 5 December 2026 (payout email method, a typed payout account kept through a password reset, void a whole payout, no correction without a share, no forfeit email, "Settled by hand", §S15); v9 records the owner's decisions on the build review (§S15) and that §S14 is applied to `docs/ARCHITECTURE.md` v18. v2–v7 applied six five-reviewer reviews of PR #26 and the owner's answers; v8 simplifies Phase 3 with the owner on 5 December 2026: rare cases are handled by hand, not by the system (§S15).

§S14 lists what this part added to the core sections; they were applied when it was built (CLAUDE.md: "update it in the same change").

Phase 3 adds a second kind of customer. Supermarkets never sign in: staff enter their orders in the staff admin, Charis delivers, and the supermarket pays afterwards. A branch can be linked to a distributor, who earns a share of each order once the supermarket has paid in full. Linked distributors see their shares and payouts in the portal and keep their payout bank account there.

---

### S1. How the parts connect

```mermaid
flowchart LR
  STAFF(["Charis admin"]) --> ACCESS["Cloudflare Access"] --> ADM["Staff admin · Supermarkets<br/>/supermarkets/orders · /accounts<br/>/owed · /payouts · Settings › Prices"]
  DIST(["Linked distributor"]) --> PORTAL["Distributor portal<br/>/supermarkets · Profile › Payout account"]

  subgraph SB["Supabase (same project)"]
    FN["sm_* functions · record_payout · set_payout_account<br/>security definer · is_admin() / approved_distributor_id()<br/>expected_version"]
    T[("sm_accounts · sm_branches · sm_orders<br/>sm_order_lines · sm_invoices · sm_payments<br/>distributor_payouts · payout_lines · payout_accounts")]
    P1[("Phase 1: distributors · product_variants<br/>variant_prices · bank lock · notification_jobs")]
    P2[("Phase 2: outlets")]
    V["my_sm_shares · my_payouts · my_payout_account<br/>admin_sm_* views"]
    EF["invoice-pdf (kind = supermarket)<br/>send-notifications"]
  end

  ADM -- "supabase-js, admin session (aal2)" --> FN
  ADM --> V
  PORTAL -- "supabase-js, distributor session" --> V
  PORTAL -- "set_payout_account" --> FN
  FN --> T
  T -. "branch = outlet" .-> P2
  T -. "prices, distributor, bank account" .-> P1
  FN -- "invoice row, email job" --> EF
```

The cycle, end to end:

```mermaid
sequenceDiagram
  participant A as Admin
  participant DB as Postgres
  participant D as Distributor (portal)
  A->>DB: create_sm_order(key, account, branch, lines, charge, part, shown prices, shown distributor, branch version)
  DB->>DB: copy prices and branch's distributor · invoice v1 · event
  A->>DB: set_sm_delivery_date(order, date, version)
  A->>DB: mark_sm_delivered(order, version, date, received_by, quantities)
  DB->>DB: fewer delivered → invoice v2 · share follows the invoice
  A->>DB: record_sm_payment(order, version, amount, ref, checked)
  DB->>DB: received ≥ invoice total → share due
  D->>DB: read my_sm_shares (share due)
  A->>DB: record_payout(key, distributor, orders, account_version, phone_confirmed)
  DB->>DB: payout + lines · email job
  D->>DB: read my_payouts
```

### S2. What changes where

| Part | Change |
|---|---|
| `supabase/migrations` | One migration for the new tables, grants, views and functions below, with pgTAP tests. Needs Phase 1's migrations and Phase 2's `outlets`. It also **replaces these existing objects** (each stays compatible with the apps already live, §S13.1): `private.check_credits` (searches `sm_payments` too, §S6.4), `private.replace_older_emails` and `private.job_still_true` (payout email families, §S11), `notification_jobs` (new nullable `payout_id` and `about` columns, new template values), `public.update_profile` (a phone change needs a fresh sign-in and queues an email, §S6.5), `private.decide_distributor` (sets the trusted phone on approval, §S6.5), `private.stamp_email` (sets `about`) and `public.resend_notification` (copies `payout_id` and `about`), `public.delete_draft_outlet` (refuses an outlet that is a branch), and Phase 2's `public.close_distributor(id, expected_version, customer_message, internal_note, hide_linked_outlets, shown_outlet_ids)`, dropped and recreated with one more defaulted argument, `shown_forfeit_kobo bigint default null`, as Phase 2 did when it added `shown_outlet_ids`; a call with the six old arguments still works (also forfeits unpaid shares, §S6.3). `distributors` gains the nullable `trusted_phone`, `trusted_phone_set_at` and `trusted_phone_reason`, and the `distributor_events.type` check gains `phone_changed`, `phone_trusted`, `shares_forfeited`, `shares_restored` and `payout_account_changed` (a payout correction is an `sm_events` row). Each replaced function starts from its latest definition in the live migration set (for example `resend_notification` from `20261203000600`, `job_still_true` and `stamp_email` from `20261203000100`, `close_distributor` from `20261204000100`). `admin_queue_counts` is **not** changed: the live admin parses its queue names strictly, so the supermarket queues are a new view, `admin_sm_queue_counts` (§S11) |
| `supabase/functions/invoice-pdf` | Takes `kind` (`distributor` or `supermarket`) with the invoice id; **a request without `kind` is a distributor invoice**, so the live Phase 1 trigger keeps working while the two deploy separately. The supermarket kind reads `public.sm_invoice_for_pdf`, finishes with `public.finish_sm_invoice_pdf` (PostgREST exposes only `public`), and has its own snapshot schema and text: account, branch, delivered quantities, the version number and issue date, "Received when issued", "Amount due" and the copy's paid line ("Paid in full. Nothing is owed on this invoice.", or "This copy shows payments received up to {date}. If you have paid since then, ask Charis for an updated copy before paying."). A `remake` action, accepted only from the database for a supermarket invoice whose PDF is ready, uploads a file only when none is stored and finishes with `public.finish_sm_invoice_remake`, which records the new fingerprint (owner, 6 December 2026). It prints no lead time, no dealer reference and no delivery charge; the transfer narration is the account reference and the invoice number. Stored at `invoices/sm/{invoice_id}.pdf`. It prints "LPO number" and, with the seller, "TIN: …" when the version's snapshot has them. A `receipt` action (owner, 6 December 2026), accepted only with a staff session and `kind: supermarket`, takes the **order** id, asks `public.can_read_sm_receipt` as that user, reads `public.sm_receipt_for_pdf` and returns the receipt PDF (`receipt.ts`) straight away as `receipt.pdf`; nothing is stored (§S6.1) |
| `supabase/functions/send-notifications` | No change: emails are built in SQL (subject and text in the job's payload), so the six new emails (§S11) need only database code |
| `apps/admin` | New `src/supermarkets/` (routes in §S7). Settings › Prices gains the supermarket price column. The distributor page gains a Supermarkets tab. The home page gains three figures |
| `apps/portal` | New `src/supermarkets/` (My supermarkets, Payouts). Profile gains the payout account card |
| `packages/shared` | `lib/money.ts` gains `shareOf(lines, part)` for on-screen previews only; `lib/rpc.ts` gains typed wrappers; status labels for the new badges |
| `apps/website` (the public website) | No change |

### S3. Principles carried over

The platform rules hold unchanged (§1). The ones that matter most here:

- **The database works out every amount.** Screens show previews; invoice totals, margins, shares and balances are computed in Postgres from copied prices and recorded quantities. No function accepts a total, a margin or a share from the browser. The one exception is a payout's lines: they record what staff actually sent from the bank (§S6.5), and the database checks them against the distributor's orders.
- **History is append-only.** A changed order, a short delivery or a return issues a new invoice version. A wrong payment, payout or delivery is voided with a reason and kept.
- **Snapshots, not references.** An order copies both prices, the branch's distributor, the account's billing details, the branch address and Charis's seller details when it is entered. A payout copies the bank account it paid and the number called.
- **One transaction per business event,** with its event row and any email job.

### S4. Data

All money is integer kobo (`bigint`, above or equal to zero unless stated). Dates are `date` in `Africa/Lagos`.

#### S4.1 Accounts, branches and prices

| Table | Columns |
|---|---|
| `sm_accounts` | `id`, `account_ref` (unique, `CHR-S-00001` from `private.sm_account_ref_seq`, never changes), `name`, `billing_mode` (`branch` / `head_office`), `contact_name`, `phone_e164`, `email` (nullable), `billing_address`, `state` (checked against `locations`), `internal_note`, `status` (`active` / `closed`), `version`, timestamps |
| `sm_branches` | `outlet_id` (primary key, Phase 2 `outlets`, so an outlet is on one account at most), `account_id`, `distributor_id` (nullable, Phase 1 `distributors`; who **earns on orders**, independent of Phase 2's `outlets.distributor_id`, which says whose shop it is), `linked_since`, `version`, timestamps. A `branch` account has at most one branch (checked by the functions) |
| `variant_sm_prices` | `id`, `variant_id` (unique), `price_kobo` (above zero), `version`. Separate from `variant_prices` so its access rule can differ (§S7). History by the Phase 1 `settings_history` trigger, which keys rows on `id` |
| `sm_events` | append-only timeline for accounts, branches, orders and payouts: `account_id`, `order_id`, `payout_id` (each nullable), `type`, `actor_id`, `at`, `visibility` (`internal` / `distributor`), `data jsonb` |

#### S4.2 Orders and invoices

| Table | Columns |
|---|---|
| `sm_orders` | `id`, `order_number` and `invoice_number` (from Phase 1's `private.order_number_seq` and `private.invoice_number_seq`; **Decision:** one invoice number series, and sharing the order series too is a technical choice so no number is used twice), `account_id`, `outlet_id`, `idempotency_key` (unique), `request_hash`, `distributor_id` (copied from the branch when that distributor is approved, otherwise null), `forfeited_closed_at` and `forfeited_close_event` (set by a close, §S6.3), `forfeited_unlinked_at` and `forfeited_unlink_event` (set by a branch unlink), `written_off_at`, `written_off_kobo` (the debt written off), `write_off_reason` — three separate causes, each set and cleared only by its own functions; an order's share is **forfeited** while any of them is set, `delivery_charge_kobo`, `distributor_part_kobo` (§S6.2), `account_snapshot`, `branch_snapshot`, `seller_snapshot`, `status` (`invoiced` / `scheduled` / `delivered` / `cancelled`), `delivery_date`, `delivered_on`, `received_by`, `entered_by`, `version`, timestamps, `lpo_number` (the supermarket's order number, optional, trimmed, 1 to 60 characters, owner, 6 December 2026) |
| `sm_order_lines` (`keep_fixed`, except `qty_ordered`, `qty_delivered`, `qty_returned` and `removed`, which only the change, delivery and return functions write) | `order_id`, `line_no`, `variant_id`, `product_name`, `variant_label`, `ordering_unit`, `units_per_ordering_unit` (copied), `sm_unit_price_kobo`, `dist_unit_price_kobo` (copied; null when the variant has no distributor price, which counts as no margin), `qty_ordered`, `qty_delivered` (null until delivered), `qty_returned` (default 0), `removed` (a line taken off before delivery) |
| `sm_invoices` | `id`, `order_id`, `version_no` (unique together), `issued_at`, `issued_by`, `reason` (staff only), `distributor_reason` (shown to the distributor when this version lowers their share), `lines jsonb` (each line's billed quantity, supermarket price, distributor price and total), `total_kobo`, `margin_kobo`, `bank_snapshot`, `received_at_issue_kobo`, `pdf_status`, `pdf_sha256`, `pdf_ready_at`, `superseded_at`, `lpo_number` and `charis_tin` (copied from the order and from settings when the version is issued; null on versions issued before 6 December 2026) |
| `sm_returns` | `order_id`, `line_no`, `qty`, `reason`, `distributor_reason` (empty when the order has no distributor, (owner, 6 December 2026)), `by`, `at`, `voided_at`, `voided_by`, `void_reason` |
| `sm_payments` | `order_id`, `method` (`transfer` / `cash` / `cheque`), `received_on`, `amount_kobo` (above zero), `bank_txn_ref` (null for a manual credit), `ref_key`, `bank_amount_kobo` (at least `amount_kobo`), `manual_payer`, `manual_statement_line`, `manual_reason` (a transfer with no reference, as §7.4), `shared_with uuid[]` (other order ids, distributor or supermarket), `shared_reason`, `similar_to uuid[]`, `similar_reason`, `bank_checked` (true for a transfer or a cheque: "arrived" or "cleared"), `note`, `by`, `at`, `corrects`, `voided_at`, `voided_by`, `void_reason` |
| `sm_refunds` | `order_id`, `amount_kobo`, `refunded_on`, `note`, `by`, `at`, `voided_at`, `voided_by`, `void_reason` |
| `sm_credit_moves` | an account's credit applied from one order to another of the same account: `from_order_id`, `to_order_id`, `amount_kobo` (above zero), `reason`, `by`, `at`, `voided_at`, `voided_by`, `void_reason` |

**Append-only.** `sm_events`, `payout_account_history` and `sm_invoices` (except `superseded_at` and the PDF columns) take the Phase 1 `keep_fixed` trigger. `sm_orders` takes it too, allowing only `status`, `delivery_date`, `delivered_on`, `received_by`, the charge and part, `distributor_id`, the forfeit and write-off columns, `lpo_number`, `version` and `updated_at`; its snapshots never change. The voidable tables allow only these, through their functions: `sm_payments`, `sm_refunds`, `sm_returns`, `sm_credit_moves` — the `voided_*` columns, once; `distributor_payouts` — the `voided_*` columns, once, and `version`. A payout is corrected by `correct_payout`, which voids it and records the corrected one in one transaction (`corrects` points at the original), so both stay.

**Billed quantity** of a line: `qty_ordered` before delivery; `qty_delivered − qty_returned` after (a removed line is 0). The current invoice is the version with no `superseded_at`; its `lines` hold the billed quantities.

```mermaid
erDiagram
  SM_ACCOUNTS ||--|{ SM_BRANCHES : "has"
  OUTLETS ||--o| SM_BRANCHES : "is"
  DISTRIBUTORS |o--o{ SM_BRANCHES : "linked to"
  SM_ACCOUNTS ||--o{ SM_ORDERS : "billed"
  SM_BRANCHES ||--o{ SM_ORDERS : "delivered to"
  SM_ORDERS ||--|{ SM_ORDER_LINES : "copies"
  SM_ORDERS ||--|{ SM_INVOICES : "versions"
  SM_ORDERS ||--o{ SM_PAYMENTS : "paid by"
  SM_ORDERS ||--o{ SM_RETURNS : "returns"
  DISTRIBUTORS ||--o| PAYOUT_ACCOUNTS : "keeps"
  DISTRIBUTORS ||--o{ DISTRIBUTOR_PAYOUTS : "paid"
  DISTRIBUTOR_PAYOUTS ||--|{ PAYOUT_LINES : "covers"
  SM_ORDERS ||--o{ PAYOUT_LINES : "paid out in"
```

#### S4.3 Payouts

| Table | Columns |
|---|---|
| `payout_accounts` | `distributor_id` (primary key), `bank_name`, `account_name`, `account_number` (10 digits), `changed_at`, `version` |
| `payout_account_history` | append-only copy of every save: `distributor_id`, `version` (the account's version after that save), the three fields, `changed_at`, `session_id` |
| `distributor_payouts` | `id`, `distributor_id`, `idempotency_key` (unique), `request_hash`, `paid_on`, `method`, `reference`, `account_snapshot` (bank, name, number; the saved account's `version` when one was paid, or the account staff typed when none was saved), `phone_number_called` (as given), `trusted_phone_at_record` (possibly empty), `account_changed_after_call`, `phone_confirmed`, `total_kobo` (above zero), `corrects` (the payout this one corrects), `correct_reason`, `version`, `recorded_by`, `recorded_at`, `voided_at`, `voided_by`, `void_reason` |
| `payout_checks` | `id`, `period_from`, `period_to`, `matched`, `note` (any bank debit with no payout, followed up by hand), `done_by`, `done_at`; one row per check |
| `payout_lines` | `payout_id`, `order_id`, `amount_kobo` (may be negative: an adjustment), `reason` (for an adjustment, the distributor reason saved when the line is recorded, (owner, 6 December 2026)), unique on (`payout_id`, `order_id`) |
| `sm_adjustment_settlements` | a share or held adjustment **settled outside the site** (**Decision**, owner, 5 December 2026; any share, with undo, owner, 6 December 2026): `id`, `order_id`, `kind` (`share`: a due share settled, lowers what is owed; `adjustment`: a held negative adjustment settled, raises it to 0; rows from before the change are `adjustment`, their old meaning), `amount_kobo` (above zero; `kind` gives the direction), `note` (staff only), `by`, `at`, `payout_id` (the payout voided as "got this money", when the settlement came from that void), `undone_at`, `undone_by`, `undo_reason`. Rows are never deleted and only the undo columns can be set (`keep_fixed`); admin read only |

### S5. Money rules

Each rule is one SQL function in `private`, used by every view and function, so the screens, the PDF and the tests all read the same figures.

| Function | Rule |
|---|---|
| `sm_invoice_total(order)` | 0 for a cancelled order; otherwise Σ billed quantity × `sm_unit_price_kobo` (current invoice) |
| `sm_margin(order)` | Σ billed quantity × max(0, `sm_unit_price_kobo` − coalesce(`dist_unit_price_kobo`, `sm_unit_price_kobo`)) — a null distributor price gives no margin |
| `sm_share(order)` | 0 without a distributor or when cancelled; otherwise max(0, margin − `distributor_part_kobo`) (**Decision**, 5 Dec 2026: never negative). A change, short delivery or return that drops the margin below the part floors the share at 0; the part is not changed |
| `sm_received(order)` | Σ payments not voided + Σ credit moved in − Σ credit moved out − Σ refunds (moves and refunds not voided) |
| `sm_balance(order)` | received + `written_off_kobo` (when written off) − invoice total: below zero the supermarket owes; above zero the account holds that much **credit** (§S6.4) |
| `sm_payment_status(order)` | checked in this order: `cancelled`; `written_off`; `overpaid` (balance above 0); `paid` (balance 0, including a ₦0 invoice with nothing received); `unpaid` (nothing received); `part_paid` |
| `sm_paid_out(order)` | Σ `payout_lines` of payouts not voided |
| `sm_settled(order)` | Σ active settlements (not undone), signed: + `amount_kobo` for `share`, − `amount_kobo` for `adjustment` (owner, 6 December 2026) |
| `sm_forfeited(order)` | any of `forfeited_closed_at`, `forfeited_unlinked_at`, `written_off_at` set |
| `sm_share_earned(order)` | when forfeited: min(share, paid out + settled) — what was paid or settled stays earned (Charis may choose to pay a closed distributor outside the app and record it); otherwise the share when received ≥ invoice total, else min(share, paid out + settled) |
| `sm_share_owed(order)` | earned − paid out − settled (**Decision**, owner, 6 December 2026: a share is owed only when Charis's records say it is unpaid and unsettled). A `share` settlement lowers it; an `adjustment` settlement raises a negative amount to 0. Above zero: payable, and the `record_payout` cap uses the same terms (share − paid out − settled), so the amount shown as due is always payable. Below zero: an **adjustment** (a return after a payout) taken off the distributor's next payout. **Decision** (5 Dec 2026): distributors never owe Charis; an adjustment with no later payout is settled outside the app and is not chased (§S6.5) |
| `sm_share_status(order)` | checked in this order: `none` (no distributor); `paid_out` (anything paid out or settled, owed 0 — also when forfeited later, since shares already paid are never affected; the portal words it "Settled outside the site" when only settled); `adjusted` (owed below 0); `forfeited` (forfeited, owed 0 — the cause shown is the earliest set); `nothing` (share 0 and nothing paid out: a cancelled or ₦0 order); `due` (owed above 0); `pending` |
| `sm_complete(order)` | cancelled, written off, or delivered with balance ≥ 0 |
| `sm_account_credit(account)` | Σ over its orders of max(0, balance): what Charis owes the account |
| `sm_account_owed(account)` | Σ over its delivered orders, not cancelled or written off, of max(0, −balance) |

- **Adjustments are not stored separately.** A return after a payout lowers the share; `sm_share_owed` becomes negative, and the payout screen lists it with the `distributor_reason` of the invoice version that lowered it (**Decision:** taken off the next payout, with the reason). When several versions add to one adjustment, each version's reason is listed. Once an adjustment is in a payout, that payout line keeps the reason it was recorded with (`payout_lines.reason`), so a later return never changes the reason shown against an earlier payout (owner, 6 December 2026).
- **A removed payment after a payout** claws nothing back (**Decision**, 4 Dec 2026: payments are recorded only once the money has arrived): once anything is paid out, `sm_share_earned` stays at least min(share, paid out), so only a lower share gives an adjustment.
- **Days and weeks.** "To deliver this week" means a delivery date from today to today + 6, in Lagos dates; "delivery date passed" means a delivery date before today and the order not delivered or cancelled. All dates use `private.clock_now()` in `Africa/Lagos`.
- **Who owes us** (`admin_sm_owed`) returns one row per account, oldest unpaid delivery first: Σ unpaid balance of delivered orders that are not cancelled or written off (gross: credit on other orders is not netted off; it is shown separately), the count of those orders, the oldest `delivered_on`, and days since it (Lagos dates; the delivery day is 0). Filters: the account's `state`, and any branch's linked distributor.
- **Statement** (the function `admin_sm_statement(account, from, to)`, admin check inside): one row per event in date order — each invoice version (the change in total it made: v1 the full total, later versions the difference), payment, correction, void, refund, credit moved in or out, write-off, write-off undone — with the running balance; with a `from` date, an opening "Balance brought forward". The account page shows three labelled figures: "Delivered, unpaid" (`sm_account_owed`, the same as Who owes us), "Charis owes (credit)" (`sm_account_credit`) and "Balance" (the statement's closing balance, which also counts invoices not yet delivered). A write-off appears on the statement as its own line ("Written off ₦X") that brings that order's counted debt to 0; the statement still shows the invoice it wrote off. A cancel appears as the ₦0 version it issues.

### S6. Rules the functions enforce

#### S6.1 Orders

- **Mark delivered from Invoiced** (**Decision**, 5 Dec 2026, build review): `mark_sm_delivered` also accepts an order with no delivery date and sets `delivery_date` to `delivered_on`; undoing that delivery returns the order to Delivery date set with that date.

- Only an `active` account and one of its branches, whose outlet has a name, town and street address (a phone is optional, owner, 29 December 2026, migration `20261229000200`). Every line's variant has a supermarket price; quantities are whole numbers from 1 (**Decision**, 5 Dec 2026: Phase 1 minimums and steps do not apply). At least one line.
- **Prices from the list only** (**Decision:** no per-order price or discount): `create_sm_order` and `change_sm_order` take variant ids and quantities, never prices. **Decision** (5 Dec 2026): an order is never re-priced, never moved to another branch or distributor, and never reopened; a wrong order is cancelled before delivery and entered again.
- Issuing an invoice version with something owed needs the bank account to be ready (§5.5) and takes the bank lock `for share`, as Phase 1 does; so while the account is not ready, a short delivery or return on an order with money owed is refused with the Phase 1 "bank account not ready" message and staff wait until the lead developer and the admin setting match. A version with nothing owed (paid, or ₦0) is issued without it.
- `change_sm_order` keeps each existing line's copied prices; a new line copies the current list prices. **Decision** (5 Dec 2026): it is refused once any payment not voided is recorded on the order, or after delivery; extra goods go on a new order.
- `issue_sm_invoice_copy(id, expected_version, reason)` issues a new version with the same billed lines (after payments, so the PDF shows what was received, or after a bank account change).
- **Bank account changes.** `can_read_sm_invoice` allows a download only of the current version (for a cancelled order, its ₦0 "Cancelled" version, so staff can send it), and, when something is owed, only while its `bank_snapshot` equals the account in force (§5.5). Supermarket invoices with money owed and another account appear in the `sm_new_version` queue of `admin_sm_queue_counts`, cleared by `issue_sm_invoice_copy`. A copy is also out of date when the money received has changed since it was issued: `admin_sm_stale_copies` lists both causes, `can_read_sm_invoice` refuses either, and `sm_new_version` counts them, except a fully paid order whose LPO number is unchanged (`in_queue` false; owner, 10 December 2026). The tile shows the count and the reason only, with no age (owner, 10 December 2026). A PDF lost after a restore from backup is re-made from its saved version with `remake_sm_invoice_pdf` (staff, with a reason, audited); a file still stored is never replaced (owner, 6 December 2026). While an order is written off, `can_read_sm_invoice` refuses its copy and `remake_sm_invoice_pdf` refuses to make it again; undoing the write-off lifts both (owner, 6 December 2026).
- **LPO number and TIN (owner, 6 December 2026).** `create_sm_order` takes an optional `lpo_number` (trimmed; at most 60 characters with at least one letter or number, otherwise `invalid_fields`); it is part of the request hash only when given, so an earlier request's key still matches. `set_sm_lpo_number(id, expected_version, lpo_number)` changes or clears it (an empty value clears it), refused on a cancelled or written-off order, with an `lpo_number_set` event. Each invoice version copies the order's LPO number and the Charis TIN in settings when it is issued. A copy whose LPO number differs from the order's is out of date: `admin_sm_stale_copies` lists it with cause `lpo`, `can_read_sm_invoice` refuses it and `sm_new_version` counts it; `issue_sm_invoice_copy` clears it. A TIN change, like the other seller details, leaves issued copies as they are.
- **Receipt (owner, 6 December 2026).** `private.sm_receipt_ok(order)` is true only for an order that is not cancelled or written off, whose current version is not cancelled and has a total above ₦0, with a balance of exactly ₦0, no refund and no credit moved out not voided, and whose current version's LPO number equals the order's. `can_read_sm_receipt(order_id)` is that check for an admin; `sm_receipt_for_pdf(order_id)` (service role) returns the order's snapshots, the current version's number and LPO number, the TIN saved now, the total, the amount received, each payment and each credit moved in (date, method, reference, amount) and the date paid in full (the latest of those dates, as every row adds money), or null when the check fails. The "paid in full on" date is the latest payment date counted (the latest `received_on`, or the day a credit was moved in), even when a payment recorded later carries an earlier date; a payment with no reference (cash, or a cheque saved with no bank or number) gives a null reference, which the PDF prints as "None". Receipts are made on request and not stored: a receipt only restates records, every request checks them again, so nothing can go out of date, and no storage, fingerprint or remake is needed. Its number is the invoice number ("Receipt for CHR-INV-…").
- Delivery date: from today in Lagos. A wrong date is corrected with a reason (an event records the old date).
- Delivered on: not in the future, not before the order was entered. Delivered quantities from 0 to ordered. Any lower quantity needs a reason and issues a new invoice version.
- A return: up to delivered − returned for that line, reason required, new invoice version. An invoice can reach ₦0 but never below.
- Cancel: before delivery only (**Decision**, 5 Dec 2026: a delivered order is never cancelled), with a reason. `cancel_sm_order(id, expected_version, reason, refund_on, refund_note, money_sent_back)` issues a ₦0 version whose PDF reads "Cancelled. Nothing is owed. Do not pay the earlier invoice." (downloadable) and, when anything was received, records the refund of `sm_received` in the same transaction; `money_sent_back` must be true then. It is refused while credit moved in from another order is not voided ("Undo the applied credit first"). No payment can be recorded on a cancelled order.
- Write-off (**Decision**, 5 Dec 2026): `write_off_sm_order(id, expected_version, reason)` on a delivered order with balance below 0 sets `written_off_at` and `written_off_kobo` (the debt), which completes the order and forfeits its share; `undo_sm_write_off(id, expected_version, reason)` clears only those two columns when the money later arrives. Other forfeits on the order are unaffected. While an order is written off, every function that changes its money or lines is refused (payments, corrections, refunds, credit moves, returns, charge change, undo delivery); staff undo the write-off first.
- Undo delivery: only with no return since and no payout of its share; clears the quantities and goes back to `scheduled`, issuing a new invoice version at the ordered quantities.

#### S6.2 Delivery charge and the distributor's part

- **Decision:** `delivery_charge_kobo` is Charis's cost. It is **not** on the supermarket invoice and is not in `sm_invoice_total`.
- `distributor_part_kobo`: 0 when there is no distributor; otherwise 0 ≤ part ≤ charge, and part ≤ margin at the moment it is entered or changed. If a later short delivery or return lowers the margin below the part, `sm_share` floors at 0 and the part is left as it was.
- **Decision:** the screen suggests half the charge; the function stores what staff enter.
- `set_sm_delivery_charge(id, expected_version, charge, part, reason, distributor_reason)` changes either amount with a reason, refused once a payout line of a payout not voided exists for the order.

#### S6.3 Distributor link

- **Decision:** the link is on the branch. `set_branch_distributor(outlet_id, distributor_id, reason, expected_version)` needs an **approved** distributor or null and a reason, and affects new orders; saving the distributor already linked does nothing and forfeits nothing. It never reads or writes `outlets.distributor_id` (**Decision**, 4 Dec 2026: the two links are separate). **Decision** (5 Dec 2026): it sets `forfeited_unlinked_at` and `forfeited_unlink_event` on the old distributor's orders for that branch that are not cancelled and not already unlink-forfeited.
- **Restore after a mistaken unlink** (**Decision**, 5 Dec 2026): `restore_unlinked_shares(outlet_id, unlink_event_id, reason)`, admin, clears `forfeited_unlinked_at` on the orders that unlink forfeited, while their distributor is approved. It does not change the branch's current link.
- An order copies the branch's distributor at entry **only if that distributor is approved**; otherwise the order has no distributor and the branch page says to link another or none. `create_sm_order` and `set_branch_distributor` take the distributor row `for share` first (§S10), so they cannot interleave with a close.
- **Closed distributors are not paid** (**Decision**, 4 Dec 2026). The replaced `close_distributor` (with `shown_forfeit_kobo`) in the same transaction sets `forfeited_closed_at` and `forfeited_close_event` on **every** order of that distributor that is not cancelled and whose `forfeited_closed_at` is empty (an earlier close keeps its own stamp) — pending, due, paid out or adjusted. Because a forfeited order earns min(share, paid out) (§S5), shares already paid out are untouched (owed 0), nothing more is paid, a payout voided later pays nothing, and a return after a payout is an adjustment on the next payout, if any. The close dialog first shows the number and ₦ total of unpaid shares that will be forfeited (the function `admin_sm_forfeit_preview(distributor_id)`); the close is refused when `shown_forfeit_kobo` is given and no longer equals that total.
- **Restore after a mistaken close** (**Decision**, 5 Dec 2026): `restore_forfeited_shares(distributor_id, close_event_id, parts jsonb, reason, shown_orders uuid[])`, admin, only while the distributor is approved again, clears `forfeited_closed_at` on the orders that close forfeited and records an event. **Decision** (5 Dec 2026): it also gives the distributor to the orders entered between that close and the reopen for branches linked to them at the time of the restore that have no distributor, are not cancelled and have no payout line. These orders are the rows of `admin_sm_restore_candidates`, the one list both the screen and the function use. `parts` gives each such order's distributor part, typed by staff with no default, at most the charge and the margin. `shown_orders` is the list the confirmation showed; when the orders the restore would give back differ, it answers `orders_changed` and changes nothing (owner, 6 December 2026). Forfeits by an unlink or a write-off are not touched.
- The payout screen offers no payout to a distributor who is not approved. **Decision** (5 Dec 2026): if Charis pays one anyway outside the app, staff record it from the distributor's page and it is accepted.

#### S6.4 Payments

- `record_sm_payment(id, expected_version, method, received_on, amount, ref, bank_amount, manual_payer, manual_statement_line, manual_reason, shared_with, shared_reason, similar_to, similar_reason, bank_checked, note)` needs an amount above zero and a date not in the future. A transfer needs `bank_checked` and either a bank reference or the manual route (payer, statement line, reason, and the similar-credit check of §7.4). A cheque needs `bank_checked` (cleared), the drawer bank and the cheque number; its key is `CHQ:` + bank + number, kept apart from transfer references, so one cheque cannot be recorded twice and two banks' cheques with the same number do not clash. `bank_amount` is at least `amount`. `record_sm_payment` also takes `cheque_bank` and `cheque_number` (stored on `sm_payments`). `record_sm_payment` is refused on a cancelled order.
- **Decision:** payments may be recorded before delivery.
- **Decision** (4 Dec 2026): a payment is recorded only once the money has arrived (a cheque once cleared). The screen says so beside the method.
- **One reference, one use, across both kinds of customer** (**Decision**, 5 Dec 2026). `ref_key` is normalised as in §7.4. The migration replaces `private.check_credits` with the same arguments: `shared_with` and `similar_to` stay `uuid[]` of order ids, from either `orders` or `sm_orders`; it searches `payment_credits` and `sm_payments` together, keeps the "refunded" exclusion for both (for a supermarket order: cancelled with its refund recorded), and its `orders` result gains `kind` (`distributor` / `supermarket`) with each invoice number read from the right table. Phase 1 `record_payment` and `correct_payment` call it unchanged, so a supermarket reference blocks a distributor payment and the other way round, under the same advisory locks; the live admin shows the other use by its invoice number, as today. The similar-credit check for manual credits covers `sm_payments` too. The parts of one bank credit may never add up to more than the whole credit.
- `record_sm_refund(id, expected_version, amount, refunded_on, note, money_sent_back, reason)` and `void_sm_refund(refund_id, expected_version, reason)`.
- `correct_sm_payment(payment_id, expected_version, method, received_on, amount, ref, bank_amount, cheque_bank, cheque_number, manual_payer, manual_statement_line, manual_reason, shared_with, shared_reason, similar_to, similar_reason, bank_checked, reason)` records a correction row that replaces the original's figures, with the same checks as a new payment; `void_sm_payment(payment_id, expected_version, reason)` removes one. Both keep the original and need a reason. Neither is allowed when the order's received would fall below its refunds plus the credit already moved out of it: staff void those first. `record_sm_refund` needs `money_sent_back` true, a date not in the future, and is at most the order's credit; `void_sm_refund` undoes one with a reason. Every function here takes the order's `expected_version`; a credit move takes both orders' versions.
- **Credit** (**Decision**, 4 Dec 2026): an overpaid order is complete and its extra is the account's credit. `move_sm_credit(from_order, from_version, to_order, to_version, amount, reason)` applies it to another order of the same account, at most the source order's credit and the target's amount owed; `void_sm_credit_move(move_id, from_version, to_version, reason)` undoes one. Both lock the two orders in id order.

#### S6.5 Payout account and payouts

- `set_payout_account(bank, name, number, expected_version)`: the distributor only (`approved_distributor_id()`), with a sign-in **made in the last 10 minutes** (the portal asks them to sign in again with their password just before saving, keeping what they typed; **Decision**, 4 Dec 2026; password only, **Decision**, 5 Dec 2026, build review, because the portal has no Google sign-in; if the Google gate is ever opened, a Google-only distributor first sets a password, §5.1, before saving a payout account or phone). The rule (`private.fresh_sign_in`, as built) takes the token's `session_id`, finds that `auth.sessions` row for the caller, and requires the later of its `created_at` and its newest `auth.mfa_amr_claims` entry to be within the last 10 minutes. A stale sign-in is refused with `NotAllowed` and the detail `sign_in_again`, which the new portal shows as "Sign in again to save this. What you typed is kept." The number is 10 digits. Each save writes `payout_account_history` (with the new version) and an email job ("Your payout account was changed"), raises `version`, and sets `changed_at`.
- The replaced `update_profile` applies the same fresh-session rule when the phone changes, writes the old and new phone to `distributor_events`, and queues the "phone changed" email. Until the new portal is released, the live portal shows its general "We couldn't reach Charis" message for this refusal; that short window is accepted (§S13.1).
- **Trusted number** (`distributors.trusted_phone`): set by the replaced `decide_distributor` to the phone on file only when the outcome is `approved` and the column is still empty; a reopen never sets or changes it. The migration leaves it empty for distributors approved before Phase 3 (a phone could have been changed in the live portal since approval); staff confirm each one's number and set it with `trust_distributor_phone` before their first payout, and the payout screen says so. It changes only through `trust_distributor_phone(distributor_id, phone, check_method, reason, expected_version)` (**Decision**, 5 Dec 2026): admin, after checking the number another way (`check_method`: called the trusted number, in person, or by video), with a reason, an event and an email to the distributor. A portal phone change never moves it. The payout screen shows it, and the current phone when it differs.
- `record_payout(idem_key, distributor_id, lines jsonb, phone_called, phone_confirmed, account_version_paid, account_typed, paid_on, method, reference)` — recorded **after** the money is sent, as what was sent (**Decision**, 5 Dec 2026, owner: always recorded once the money has gone):
  - accepted whether or not the distributor is still approved, a trusted number is set, the number called is the trusted one, or a payout account was saved (then `account_typed` gives the account it was sent to). The payout stores `phone_number_called`, `trusted_phone_at_record` and `phone_confirmed` as they were, for the record; there is no exception queue;
  - refuses only what cannot be true: an order that is not this distributor's, a line of zero, a positive line above the order's unpaid share (`sm_share` − `sm_paid_out` − `sm_settled`, so a share is paid or settled only once), a total of zero or less, a `paid_on` in the future, neither a saved account version nor a typed account, or a key reused with a different request;
  - `lines` is `[{order_id, amount}]`: a positive amount pays a share; a negative amount is an adjustment the screen showed. The screen sends every due share chosen in full and every adjustment left ticked; an adjustment staff untick, only to record money already sent without it, is left out and stays owed (**Decision**, 5 Dec 2026, build review);
  - `account_version_paid` is the account version the screen showed; the payout copies it from `payout_account_history` and sets `account_changed_after_call` when it is no longer current;
  - locks the distributor row, the payout account row and each order in id order; writes an event and an email job.
- `correct_payout(id, expected_version, lines, paid_on, method, reference, reason)`, admin, (`lines` are the lines as they should have been: a share left out of `lines` is taken off and becomes due again, and a line of 0 is refused (the admin screen turns a share set to 0 into a share left out); a correction that would leave no share (no line above zero: no lines, every share set to 0, or adjustments only) is refused with `no_shares` and nothing changes, and the screen says beside the amounts to void the payout instead (**Decision**, owner, 5 December 2026); the corrected total must be above zero, otherwise the call is refused with `total_not_positive`) corrects a payout recorded with a mistake (amount, date, method or reference): one transaction voids it and records the corrected one with `corrects` = the original, keeping both, and emails the distributor once. **Decision** (5 Dec 2026): there is one staff role today, so an admin corrects directly; when a staff role is added, a staff correction will wait for an admin's approval. It locks the distributor row (`for share`), then every order on the original payout's lines and on the new lines (`for update`, in id order), then the payout, before the settled check, the same order as `void_payout`, `record_payout` and `settle_sm_adjustment` (distributor, then orders), so they cannot deadlock or interleave. It raises the version of every order on the original payout's lines, so a settle screen opened before the correction is stale.
- `void_payout(id, expected_version, reason, money_not_sent)` voids a whole payout recorded by mistake (**Decision**, owner, 5 December 2026; the tick, owner, 6 December 2026: Void needs a reason and the tick "{distributor name} did not receive this money". This covers money that never went out, and money that went to someone else. In both cases their shares become due again. If the money went to someone else, staff recover it outside the app. Money the distributor did receive cannot be voided; revised on 6 December 2026: money the distributor did receive is now voided with "got this money", through `void_payout_outcome` below). Staff only, version-checked (a repeat or a stale screen returns `stale`), a reason is required, `money_not_sent` (the parameter keeps its name for the live screens) must be true, meaning the distributor did not receive this money (otherwise it is refused on the field `money_not_sent`), and the `payout_voided` event is written in the same transaction. Its shares become owed again and can go in a later payout, except that a closed or unlinked distributor's (or a written-off order's) shares stay forfeited, because a forfeited order earns only what is still paid out (§S5). It is refused with `settled_by_hand` when any order it covers has an active settlement (either kind) (owner, 6 December 2026). The payout stays listed as voided with its reason for staff (`admin_sm_payout_history`, which also gives `has_settlement`) and the distributor (`my_voided_payouts`), and the distributor gets the existing "Payout voided" email, now neutral (owner, 6 December 2026). The old signature stays callable for the live screens and means "did not get this money".
- `void_payout_outcome(id, expected_version, reason, outcome)` (**Decision**, owner, 6 December 2026: "Void, then choose"; this replaces the single tick on the screen). Staff only, version-checked, a reason required, and `outcome` must be `not_received` or `received` (otherwise refused on the field `outcome`). It locks the distributor (`for share`), then the payout's orders (`for update`, in id order), then the payout, and is refused with `settled_by_hand` while any of its orders has an active settlement. `not_received` is `void_payout` above: the shares become due again and the neutral "Payout voided" email is sent. `received` ("{name} got this money; the record was wrong") voids the payout and, in the same transaction, settles each line's amount outside the site (`kind` from the line's sign, `payout_id` set, the note "Settled outside the site: payout voided, they kept the money." and the reason), so the amount owed does not change; it writes the `payout_voided` event with `kept_money`, a `share_settled` or `adjustment_settled` event for each line, and sends no email.
- `settle_sm_order(id, expected_version, note)`, admin (**Decision**, owner, 6 December 2026: "Settled outside the site", for any share): marks the whole current amount owed on an order settled outside the site, for example paid another way, or waived. A due share (owed above 0) is stored as `share`, a held adjustment (owed below 0) as `adjustment`; nothing owed (pending, paid out, forfeited, nothing) is refused with `nothing_to_settle`. It needs a note, checks the order's version, takes the distributor row `for share` then the order `for update`, inserts the settlement, raises the order's version and writes a `share_settled` or `adjustment_settled` event in the same transaction. The order then owes nothing, so it never shows as "Due to you" and leaves the payout screen, the Due and Adjustments figures and the home tile. No email. The note is staff only; the distributor sees the amount (`my_sm_shares.settled_outside_kobo` and `settled_kobo`, and `my_settlements`). `settle_sm_adjustment(id, expected_version, note)` stays callable for the live screens: the same, for a held adjustment only (`nothing_held` otherwise).
- `undo_sm_settlement(settlement_id, expected_version, reason)`, admin (**Decision**, owner, 6 December 2026): undoes one active settlement with a reason. It takes the distributor `for share`, then the order `for update` (the order's version is checked), then the settlement row, sets `undone_at`, `undone_by` and `undo_reason` (the row is never deleted), raises the order's version and writes a `settlement_undone` event. The amount owed goes back to what it would be without that settlement. No email. It is refused with `undo_later_first` when the order would then show more than its share as owed (another settlement made later still holds it down; undo that one first), and with `forfeited` if it would make a forfeited order or a closed distributor's share owed. That second case cannot happen: closing and unlinking mark every share of that distributor forfeited, writing off marks the order, and a forfeited order earns only min(share, paid out + settled), so it is never owed above 0; `records_edit.test.sql` proves it for a write-off, an unlink and a close.
- **The settled lock** (`private.sm_refuse_if_settled`, active settlements only): while an order has a settlement not undone, these are refused with `settled_by_hand`: `void_payout`, `void_payout_outcome` and `correct_payout` of any payout covering the order, `void_sm_return` on it, and (new) `cancel_sm_order` and `set_sm_delivery_charge` on it, which already refuse once a payout covers the order. Undoing the settlement removes the lock. Every other path is already refused or leaves the amount owed unchanged (the paths table in the description of the pull request that made this change, re-checked against the new formula, with a pgTAP test for each row that changed); a later return holds only its own new shortfall, which can be settled too.
- **A payout account typed in the portal survives a password reset** (**Decision**, owner, 5 December 2026; **1 hour, on this device**, owner, 6 December 2026). As the distributor types, the portal keeps the unsent bank, account name, number and whether the "sign in again" step was open in that device's local storage under `charis-payout-draft:{email}`, never in a server table, so an ended session, a sign-out in another tab or a reset does not lose them. `savedAt` is set once, when typing starts, and later writes keep it, so the copy lasts at most 1 hour from the first keystroke. The step's "Forgot it? Email me a reset link" sends the reset email without leaving the page (the reset page is for signed-out people only, so the old link sent a signed-in distributor to the dashboard and lost what they typed). After the new password is saved, the portal opens Profile when the signed-in person's own email has a kept copy, and Profile fills the form from it. The copy is removed on Save, Go back and sign-out, and after 1 hour.
- `record_payout_check(period_from, period_to, matched, note)`, admin, records the weekly check that each bank debit to a distributor matches a recorded payout. A debit with no payout is recorded as a payout through the payout screen, or noted and followed up by hand.

### S7. Access

| Object | Signed out | Distributor | Admin |
|---|---|---|---|
| `sm_*` tables, `variant_sm_prices`, `payout_lines`, `distributor_payouts`, `payout_account_history` | — | — | read (through `admin_*` views), change only through functions |
| `payout_accounts` | — | own row through `my_payout_account` | read |
| `my_sm_shares` | — | rows where `distributor_id = approved_distributor_id()`; payout references only of payouts not voided | — |
| `my_sm_branches` | — | own linked branches, including ones with no orders: business name, branch name, town, state, order count | — |
| `my_payouts`, `my_payout_lines` | — | own, payouts not voided (`my_payouts` also gives the `method`) | — |
| `my_voided_payouts` | — | own payouts voided with `void_payout`, with the reason (the original of a correction is left out; its correction is in `my_payouts`; a payout voided as "got this money" is left out while all of its settlements are active, since the distributor kept that money, and is listed, with `part_settled`, once any of them is undone); `settled_kobo`, how much of the payout is still settled outside the site (its share settlements still active, between ₦0 and the payout total) (owner, 6 December 2026), so the portal shows a part-settled void plainly instead of striking it through; the account's last four digits only for a bank transfer | — |
| `my_settlements` | — | own active settlements: `id`, `order_id`, `invoice_number`, `branch_name`, `amount_kobo` (+ a share settled, − an adjustment settled), `settled_at`, `payout_paid_on` (the date of the payout voided as "got this money"); never the note | — |
| `sm_adjustment_settlements` | — | — (the share shows `settled_kobo` (adjustments) and `settled_outside_kobo` (shares) in `my_sm_shares`, active settlements only) | read |
| `admin_sm_orders`, `admin_sm_accounts`, `admin_sm_owed`, `admin_sm_payouts`, `admin_sm_totals`, `admin_sm_queue_counts`, `admin_sm_restore_candidates`, `admin_sm_outlet_choices` (kept in the database but no longer read by the admin since 12 December 2026, when Add branch moved to the outlet page; shops that are not already a branch, for Add branch, (owner, 6 December 2026)), and the functions `admin_sm_statement` and `admin_sm_forfeit_preview` | no rows | no rows | read |

- **What a distributor sees of an order** (**Decision**, PRD AC-37.3): `my_sm_shares` returns invoice number, account name, branch name, town and state, delivery status and date, payment status word, current invoice total, margin, their delivery part, share, share status and the payout it was in. Never the supermarket's contacts, payment references, internal notes, the other price, or earlier invoice versions. An adjustment shows the **distributor reason** of the invoice version that caused it: short deliveries and returns take a separate `distributor_reason` field, labelled "Shown to the distributor if this reduces their share", apart from the staff-only reason.
- **Supermarket prices are admin only.** A distributor sees margins per order, not the supermarket price list.
- Every view and function follows §5.3: `security_barrier` customer views with explicit columns, `security_invoker` admin views with `where is_admin()`, grants listed and checked by pgTAP, owner-only helpers in `private`.
- Supermarkets have no login, so there is nothing for them to call. `anon` gets nothing new.

### S8. Functions

Same pattern as §7: one transaction; lock, then check the caller, then the key or the version; write the event and any email job; return only what the caller may read.

| Function | Caller | Does | PRD |
|---|---|---|---|
| `save_sm_account(id, fields, expected_version, confirm_duplicate)` | admin | create or edit; a name equal to another account's after lower-casing and removing spaces and punctuation, or a phone (E.164) equal to another account's or branch's, needs `confirm_duplicate`; switching to `branch` billing refused with more than one branch | FR-30 |
| `close_sm_account`, `reopen_sm_account` `(id, expected_version, reason)` | admin | close refused with any order not complete, or with credit held (`sm_account_credit` above 0) | PRD §S5.1 |
| `add_sm_branch(account_id, outlet_id, distributor_id, expected_version, confirm_duplicate)`, `remove_sm_branch(outlet_id, expected_version, reason)` (refused while any order of the branch is open or has a share pending, due or adjusted) | admin | outlet on no other account; the outlet's phone (E.164) equal to another account's phone or another account's branch phone needs `confirm_duplicate`; a `branch` account takes one; remove refused with open orders | FR-30 |
| `set_branch_distributor(outlet_id, distributor_id, reason, expected_version)` | admin | §S6.3 | AC-30.7 |
| `save_outlet_billing(outlet_id, fields, head_account_id, expected_version, confirm_duplicate)` (owner, 12 December 2026) | admin | any outlet type (owner, 12 December 2026); in one transaction, and saving nothing when the reply is `duplicate` (the shop phone is checked against other accounts on both paths): a shop not yet billed either becomes the only branch of a new `branch` account from `fields` (`save_sm_account` then `add_sm_branch`), or joins `head_account_id`, which switches to `head_office` billing if it already has a shop; a billed shop's call edits its account through `save_sm_account` (keeping its billing mode); a billed shop cannot be moved to another head office When it adds the branch it passes the outlet's approved `distributor_id` as the earner (owner, 13 December 2026). `private.fill_branch_earners()`, run once by migration `20261213000100`, filled existing branches with no earner and no earlier earner change the same way, each with a `branch_link_changed` event and the usual `branch_linked` email. | PRD §S5.1   |
| `stop_outlet_billing(outlet_id, expected_version, reason)` (owner, 12 December 2026) | admin | `remove_sm_branch` only: the account stays open with no shops, so a returning shop rejoins it | PRD §S5.1 |
| `set_sm_price(variant_id, price_kobo, expected_version)` | admin | history by trigger; the screen warns when not above the distributor price | FR-31 |
| `create_sm_order(idem_key, account_id, outlet_id, lines[], delivery_charge, distributor_part, shown_prices, shown_distributor, shown_branch_version, lpo_number default null)` | admin | §S6.1, §S6.2; copies prices, an approved distributor and snapshots, and the optional LPO number (owner, 6 December 2026); invoice v1. Answers `changed` and makes nothing when a supermarket or distributor price, the branch's distributor or the branch version differs from what the screen showed, so staff confirm again; refuses a size with no ordering unit or pack size (owner, 6 December 2026) | FR-32 |
| `change_sm_order(id, expected_version, lines[], reason)` | admin | before delivery and before any payment; new invoice version | AC-32.3 |
| `issue_sm_invoice_copy(id, expected_version, reason)` | admin | same lines, new version | AC-34.1, AC-34.4 |
| `set_sm_lpo_number(id, expected_version, lpo_number)` | admin | §S6.1; not on a cancelled or written-off order; the same value changes nothing | AC-32.7 |
| `set_sm_delivery_charge(id, expected_version, charge, part, reason, distributor_reason)` | admin | §S6.2 | AC-32.6 |
| `set_sm_delivery_date(id, expected_version, date, reason)` | admin | → `scheduled`; a correction needs a reason | FR-33 |
| `mark_sm_delivered(id, expected_version, delivered_on, received_by, quantities[], reason, distributor_reason)` | admin | → `delivered`; new version if any is lower (the staff reason is then required, and the distributor reason too when the order has a distributor, (owner, 6 December 2026)) | AC-33.2 |
| `undo_sm_delivery(id, expected_version, reason)` | admin | §S6.1 | AC-33.3 |
| `record_sm_return(id, expected_version, line_no, qty, reason, distributor_reason)`, `void_sm_return(return_id, expected_version, reason)` | admin | new invoice version each; the distributor reason is required only when the order has a distributor (owner, 6 December 2026) | AC-33.4 |
| `cancel_sm_order(id, expected_version, reason, refund_on, refund_note, money_sent_back)` | admin | §S6.1; before delivery; a ₦0 version; refunds what was received | AC-32.5 |
| `write_off_sm_order`, `undo_sm_write_off` `(id, expected_version, reason)` | admin | §S6.1 | AC-33.6 |
| `record_sm_payment(...)` (arguments in §S6.4) | admin | §S6.4 | FR-35 |
| `correct_sm_payment`, `void_sm_payment`, `record_sm_refund`, `void_sm_refund`, `move_sm_credit`, `void_sm_credit_move` (arguments in §S6.4) | admin | §S6.4 | FR-35 |
| `set_payout_account(bank, name, number, expected_version)` | distributor | §S6.5 | AC-38.2 |
| `trust_distributor_phone(distributor_id, phone, check_method, reason, expected_version)` | admin | §S6.5 | AC-36.6 |
| `restore_forfeited_shares(distributor_id, close_event_id, parts, reason, shown_orders)`, `restore_unlinked_shares(outlet_id, unlink_event_id, reason)` | admin | §S6.3 | AC-36.6 |
| `record_payout(...)`, `correct_payout(...)`, `void_payout(id, expected_version, reason, money_not_sent)`, `void_payout_outcome(id, expected_version, reason, outcome)`, `settle_sm_adjustment(id, expected_version, note)`, `settle_sm_order(id, expected_version, note)`, `undo_sm_settlement(settlement_id, expected_version, reason)`, `record_payout_check(...)` (arguments in §S6.5) | admin | §S6.5 | FR-36 |
| `public.can_read_sm_invoice(id)`, `public.can_make_sm_invoice_pdf(id)` | authenticated (admin check inside) | download check: admins only, current version only, allowed bank account when something is owed; Retry check | FR-34 |
| `public.can_read_sm_receipt(order_id)` | authenticated (admin check inside) | the receipt check of §S6.1; also the order list's `receipt_ok` | AC-34.6 |
| `public.sm_receipt_for_pdf(order_id)` | service role (`invoice-pdf`) | the receipt data of §S6.1, or null | AC-34.6 |
| `public.sm_invoice_for_pdf(id)`, `public.finish_sm_invoice_pdf(id, sha256)` | service role (`invoice-pdf`) | the Phase 1 pattern for `sm_invoices` (PostgREST exposes only `public`); an insert trigger on `sm_invoices` calls `invoice-pdf` with `{kind: 'supermarket', id}`; supermarket PDFs not ready after 5 minutes appear in `admin_sm_queue_counts` with Retry, which sends `kind` | FR-34 |

### S9. Admin and portal routes

| App | Route | Screen (canvas) |
|---|---|---|
| admin | `/supermarkets/orders` | AdminOrders |
| admin | `/supermarkets/orders/new`, `/supermarkets/orders/:id` | Main (new order), AdminOrder, AdminPhoneOrder |
| admin | `/supermarkets/accounts`, `/supermarkets/accounts/new` (redirects to `/outlets/new?type=supermarket`: a supermarket is an outlet, owner 12 December 2026), `/supermarkets/accounts/:id` | AdminAccounts, AdminAccount; the billing form is on the outlet page (`/outlets/:id`) |
| admin | `/supermarkets/owed` | AdminOwed |
| admin | `/supermarkets/payouts`, `/supermarkets/payouts/:distributorId` | AdminPayouts, AdminPayout |
| admin | `/settings/prices` (column added), `/distributors/:id` (Supermarkets tab) | AdminPrices, AdminDistributor |
| portal | `/supermarkets`, `/supermarkets/payouts` | PortalSupermarkets, PortalPayouts, PortalPhone |
| portal | `/profile` (Payout account card) | PortalPayouts |

The portal shows **My supermarkets** in its navigation only when `my_sm_shares` or `my_sm_branches` has a row.

### S10. Concurrency and repeats

- `create_sm_order` and `record_payout` take an idempotency key, saved with the request in `localStorage` as in §4.4: same key and request returns the original; same key and different request is refused. The screen keeps a SHA-256 digest of each exact request with its key, never the request text, and keeps as many keys as are outstanding (no limit). A key is dropped once any reply to its request is read back, and kept while the reply was lost; the payout key covers every field sent (owner, 6 December 2026).
- Every other function sends the `version` the screen showed (a credit move, both orders' versions; a payout void, the payout's). A stale call changes nothing and returns the current state ("Changed by … at …"). `record_payout` is the exception: it records money already sent (§S6.5).
- **Lock order:** caller's `admins` row → bank lock and settings (when issuing an invoice with something owed) → distributor row (payouts and closing) → account → branch (outlet) row → order (two orders: sorted by id) → payment reference advisory locks (sorted) → payout account → orders in a payout (sorted by id).
- `record_payout` and any order change that moves a share (`change_sm_order`, `cancel_sm_order`, `mark_sm_delivered`, `record_sm_return`, `void_sm_return`, payments, refunds, credit moves, `set_sm_delivery_charge`) lock the order, so a payout uses the share as it stands after the change, or the change waits for the payout.
- `close_distributor` locks the distributor row, then that distributor's orders in id order, before forfeiting. `record_payout`, `create_sm_order`, `set_branch_distributor` and `restore_forfeited_shares` take the distributor row first (`for share`, or `for update` to forfeit or restore), so none of them can interleave with a close.
- `set_payout_account` and `record_payout` both lock the payout account row. A payout recorded after the account changed is kept, with the account version that was actually paid and `account_changed_after_call` set (§S6.5).

### S11. Notifications

Through `notification_jobs` and `send-notifications` (§9). Phase 1's rules key distributor emails on (`distributor_id`, `order_id`), and treat a job with no order as an approval email. Phase 3's emails have no Phase 1 order, so the migration changes them:

- `notification_jobs` gains `payout_id` (nullable) and `about` (`order`, `review`, `payout`, `payout_account`, `phone`, `phone_trusted`, and (owner, 6 December 2026) `branch`, `share_due`). Existing rows are set from `order_id`; the replaced `stamp_email` sets `about` on new rows the same way when the inserting function leaves it null, so unchanged Phase 1 functions keep working.
- `replace_older_emails` replaces only jobs with the same `distributor_id`, `about` and `order_id`/`payout_id`, so a payout-account email never cancels a payout or approval email.
- `job_still_true`: its "a newer job exists" check is keyed on the same (`distributor_id`, `about`, `order_id`/`payout_id`); new branches: `payout` — the payout is not voided (for "recorded") or is voided (for "voided"); `payout_account`, `phone` and `phone_trusted` — the job is the latest unsent one of its kind for that distributor; `branch` (owner, 6 December 2026): that branch is still linked to that approved distributor; `share_due` (owner, 6 December 2026): the distributor is approved and the net (due less adjustments still owed back) is exactly the saved `payload.due_kobo` (§9).
- The replaced `resend_notification` copies `payout_id` and `about`, so a resent payout email is still decided by its payout.

| Event | To | Content |
|---|---|---|
| Payout recorded | distributor | amount, date and the method used: "by bank transfer to the account ending 6789", "in cash" or "by cheque" (**Decision**, owner, 5 December 2026: the last four digits only for a bank transfer), link to the portal; never the full number (**Decision**, 4 Dec 2026) |
| Payout corrected (**Decision**, 5 Dec 2026, build review) | distributor | that Charis corrected a payout: the corrected amount, date and method, worded as above |
| Payout voided | distributor | neutral (**Decision**, owner, 6 December 2026): "Charis withdrew the payout of ₦X {method words}, dated {date}. See Payouts in your account for the reason." Sent for every void (a choice of this document, below) |
| Payout account changed | distributor | when it changed, "If this wasn't you, contact Charis now", no account details. Only the latest unsent one is sent; when it replaced an unsent one it says "changed more than once" |
| Phone changed | distributor (to the email on file) | when it changed, the same warning, no numbers |
| Trusted phone changed by staff | distributor | that Charis will now call a new number, the last two digits only, "If this wasn't you, contact Charis now" |
| Supermarket branch linked (owner, 6 December 2026) | distributor | `branch_linked`: which branch is linked, that its orders and their shares show under My supermarkets, and every branch linked now when there is more than one; no bank details (§9) |
| Money due (owner, 6 December 2026) | distributor | `share_due`: the invoice paid in full when the net rose because that order became due (otherwise, and for every fall, only the next sentence), the net due (the shares due less adjustments still owed back), how Charis pays (into the payout account, after phoning to confirm it), "add your payout account" when none is saved. Checked for the distributor at commit when any of their orders changes (due or adjusted), a payout is recorded or voided, or a settlement is made or undone; queued when there is no share_due email since the latest standing payout or standing settlement made on its own (not by a void), or the net differs from it, so a fall still above ₦0 is told as well as a rise; none when the net is ₦0 or less; sent only while the net is exactly that amount (§9) |

"Contact Charis now" in these emails carries the contact phone and email from the settings (owner, 6 December 2026; §9).

Supermarkets receive nothing (**Decision**, 5 Dec 2026: staff send the invoice PDF themselves).

No email is sent about forfeited shares (**Decision**, owner, 5 December 2026): closing a distributor sends only the Phase 1 "account closed" email, and unlinking a branch or writing an order off sends nothing. `owner_fixes.test.sql` checks that none is queued.

**Admin queues** (`admin_sm_queue_counts`, a new view beside the unchanged `admin_queue_counts`, shown on the admin home as tiles with the count and the age of the oldest item). This is the one list; DESIGN §S2 and PRD AC-35.3 refer to it:

| Queue | Tile | Leaves when |
|---|---|---|
| `sm_pdf` | Supermarket invoices not ready (after 5 minutes; tile and list both read `admin_sm_late_pdfs`, owner, 6 December 2026) | the PDF is made (Retry) |
| `sm_new_version` | Supermarket invoices needing a new version (money received changed, or the bank account changed while money is owed, owner, 6 December 2026). Fully paid orders are left out of the queue unless their LPO number changed; their order page still offers an updated copy (owner, 10 December 2026). Unlike the other queues, this tile shows the count and the reason only, with no oldest age and no 24-hour highlight (owner, 10 December 2026: the moment a copy went out of date is not tracked) | an updated copy is issued: for a money change, one that shows what has been received; for a bank change, one with the account in force (its reason notes that the supermarket was phoned that the old details are void) (owner, 6 December 2026) |
| `sm_late_delivery` | Supermarket delivery date passed | delivered, re-dated or cancelled |
| `sm_credit` | Charis holds supermarket credit | refunded or applied |
| `payout_changed` | Payout details changed | the next payout |
| `trusted_phone_missing` | No trusted number (shares due) | an admin trusts a number |
| `payout_check_overdue` | Payout check overdue | a check recorded in the last 7 days (shown only once a payout exists) |

The daily check in §11.1 adds these tiles. Once a week the admin compares the bank statement with the recorded payouts and records it with `record_payout_check`. Before sending any payout, staff look at the bank statement for a debit to that distributor since the last recorded payout; the payout screen shows "Last recorded payout to Ade Foods Ventures: 3 Dec, ₦24,000".


### S12. Tests

- **pgTAP, access:** every new table, view and function × signed out, signed in with no role, pending, declined, approved (linked and not), another distributor, closed, admin, admin without `aal2`. A distributor sees only their own shares, branches (including a linked branch with no orders) and payouts and none of the hidden columns (§S7); nobody but an admin reads supermarket prices.
- **pgTAP, money:** the worked example in PRD §S6.6 (₦240,000 → ₦192,000, share ₦37,000 → ₦29,000); delivery part above the charge or the margin refused, equal accepted; a short delivery pushing the margin below the part floors the share at 0; no-distributor orders have no share; a supermarket price at or below the distributor price, and a null distributor price, give no margin on that line; a ₦0 invoice is `paid` with share 0.
- **pgTAP, boundaries:** received of invoice total − 1 kobo (`part_paid`, `pending`), exactly the total (`paid`, `due`) and + 1 kobo (`overpaid`, `due`, credit 1 kobo); delivery date yesterday refused and today allowed, at 23:30 and 00:30 Lagos time; "this week" is today to today + 6; `delivered_on` tomorrow or before entry refused; quantity 0 and 1.5 refused, delivered 0 accepted and above ordered refused; payment dated tomorrow refused; a stale version refused; "days since" is 0 on the delivery day.
- **pgTAP, cycle:** every function × every status; `change_sm_order` refused after a payment or after delivery; cancel refused after delivery, refunds what was received, and is refused while applied credit is not undone; a cancelled order takes no payment and offers its ₦0 version; returns above delivered refused; payment before delivery makes the share due; a return after a payout gives `adjusted`, included in the next payout; voiding that return makes it payable again; undo delivery refused after a return or a payout; a wrong delivery date corrected with a reason; a short delivery or return with the bank account not ready refused when money is owed and accepted when nothing is owed.
- **pgTAP, payments:** a reference used on a distributor order then a supermarket order refused without `shared_with`, and the other way round (through Phase 1 `record_payment`); a cheque recorded twice at the same bank refused, at another bank accepted; a transfer without `bank_checked`, or a manual one without payer, statement line or reason, refused; `bank_amount` below `amount` refused; a payment void refused while its credit was moved or refunded; credit moved within an account, refused across accounts and above the credit; refund at the credit accepted, at + 1 kobo refused; a write-off refused before delivery or with nothing owed, blocks every money change, and its undo restores them.
- **pgTAP, distributors:** an order for a branch whose distributor is closed has no distributor; closing a distributor with one paid-out, one due and one pending order gives statuses `paid_out`, `forfeited`, `forfeited`; reopening leaves them forfeited until `restore_forfeited_shares`; unlinking forfeits the old distributor's unpaid shares on the branch and `restore_unlinked_shares` restores them; saving the same distributor changes nothing; `remove_sm_branch` refused while a share is unpaid; a close refused when `shown_forfeit_kobo` no longer matches; Phase 2's six-argument close still works; `delete_draft_outlet` refuses an outlet that is a branch; `set_branch_distributor` leaves `outlets.distributor_id` unchanged.
- **pgTAP, payouts:** recorded for a closed distributor, with another number called, and with no saved account (the typed account stored); refused: another distributor's order, a line of zero, a line above the unpaid share (so a share is never paid twice), `paid_on` tomorrow, the same key with a different request; `correct_payout` keeps the original and the corrected payout, and the shares follow the corrected one; `void_payout` refused without `money_not_sent` or a reason, and done with both (owner, 6 December 2026); the account changed after the call is recorded with `account_changed_after_call`; `trust_distributor_phone` moves the trusted number and queues its email.
- **pgTAP, statement:** the statement's closing balance equals the sum of `sm_balance` over the account's orders.
- **Not yet tested (follow-up):** exact counts and oldest ages of `admin_sm_queue_counts` for each tile (today pgTAP checks only that a non-admin reads none, and that recording a payout check succeeds); `record_payout_check` clearing the overdue tile; a `record_payout` or `correct_payout` whose total is zero or less (`total_not_positive`, the original payout left in place); a payout recorded for a distributor with no trusted number; `decide_distributor` setting the trusted number on a new approval; the fresh sign-in boundary for a phone change in `update_profile` (AC-38.2); 11-digit or lettered payout account numbers; a statement fixture compared row by row with a hand-worked table of running balances; a resent payout email decided by its payout; a Phase 1 job inserted without `about` getting it; a payout-account change not cancelling a pending payout email; the digits shown in the payout corrected, payout voided and phone changed emails.
- **pgTAP, emails:** the payout recorded email shows the last four digits of the account only; the trusted-phone email shows the last two digits only; the payout-account change email carries no account details.
- **pgTAP, profile:** `set_payout_account` accepted with a sign-in 9 minutes 59 seconds old and refused at 10 minutes 1 second; a 9-digit account number refused.
- **Repeats:** `create_sm_order` and `record_payout` twice with one key and the same request give one record; with one value changed, refused.
- **Playwright, admin (headless):** new account (both billing modes, duplicate warning), add branches, link a distributor, enter an order, change it, set and correct the date, deliver short, record a part-payment and the rest, see the share become due, record a return, an overpayment and its credit applied to the next order, write off a debt and undo it, cancel a prepaid order with its refund, close a distributor with the forfeit preview then reopen and restore, trust a new phone, pay the distributor, correct a payout, record the payout check, statement totals, Who owes us. Order page and payment at 375 px.
- **Owner follow-ups of 5 and 6 December 2026:** `owner_fixes.test.sql` (the payout email per method and the neutral void email, void only with the tick and a reason and its audit, visibility, shares due again or still forfeited, a voided payout carrying an adjustment holds it again, no correction without a share, no forfeit email, Settled by hand and every path it blocks, a later return holding only its new shortfall), `e2e/admin/owner-fixes.spec.ts` (the correction pointing to Void, Void with a reason, Settled by hand, the distributor's view of both), `e2e/portal/payout-account.spec.ts` (a typed payout account kept through a password reset and through an ended session, and cleared once saved or abandoned) and `tests/shared/storage.test.ts` (the kept copy's owner, its 1-hour life and that later typing does not extend it).
- **Records edit (owner, 6 December 2026):** `records_edit.test.sql` (settle a due share and a held adjustment, undo, the lock and its removal, settle then undo then void, "got this money" void and undo of its settlements, the undo refused when it would show more than the share, the forfeit rule after a write-off, an unlink and a close, cancel and delivery charge refused while settled, no state showing more due than the payout cap, no email for a settlement, an undo or a "got this money" void), `e2e/admin/records-edit.spec.ts` (settle outside the site and undo on the order page, "got this money" void, the portal words, at desktop and 375 px), `e2e/admin/owner-fixes.spec.ts` (the Void choice).
- **Playwright, portal (headless):** My supermarkets hidden for an unlinked distributor and shown for a linked branch with no orders; totals and statuses; adjustment with its distributor reason; the no-payout-account prompt; payout list; payout account save after signing in again.
- **Full cycle (headless):** PRD §S13 end to end, the admin entering and the portal checking.
- **PDF:** the supermarket invoice's version, first and current issue dates, the version it replaces and what changed, the branch ("Deliver to" or "Delivered to" as at the copy's issue date), the paid line (owner, 6 December 2026), bank account when something is due, "Paid" when nothing is, the cancelled text, and no delivery charge; a request with no `kind` still renders a distributor invoice.

### S13. Build and release order

| Step | What |
|---|---|
| 1 | Migration, grants, money functions and pgTAP (local) |
| 2 | `invoice-pdf` supermarket kind and the six emails (built in SQL) |
| 3 | Admin: prices column, accounts and branches, orders and delivery, payments, Who owes us (with Playwright) |
| 4 | Portal: payout account, My supermarkets, payouts; admin payouts and the distributor tab |
| 5 | Full cycle test (PRD §S13) on the local stack |
| 6 | After Phase 1 is live and Phase 2's outlets are in production: release as in §S13.1. Staff set supermarket prices, create accounts from existing outlets and link distributors before entering orders |

Phase 3 needs Phase 1's production database and Phase 2's `outlets`, so it goes live after both. It can be built locally at any time after Phase 2's migration exists.

#### S13.1 Production release

Follows "Releases after launch" in §11.1.

- **Compatibility.** The replaced objects (§S2) keep their names, arguments and results, so the live apps keep working while the database is ahead of them: `check_credits` refuses more reuse, never less; `notification_jobs` only gains nullable columns; `update_profile` adds a check only when the phone changes (until the new portal is out, the live portal shows its general "We couldn't reach Charis" message for it; accepted, §S6.5); `delete_draft_outlet` and `close_distributor` (Phase 2's exact arguments) only refuse or record more; `decide_distributor`, `stamp_email` and `resend_notification` only set or copy new columns; `admin_queue_counts` is unchanged, so the live admin's strict queue list keeps parsing. `invoice-pdf` treats a request without `kind` as a distributor invoice and is deployed first.
- **Order.** Confirm last night's backup → build a local database from the live migration set and run pgTAP → deploy `invoice-pdf` (it accepts requests with and without `kind`) → `supabase db push` → Retry any unsent jobs → release the admin, then the portal (`release` fast-forward). `send-notifications` is unchanged. Between `supabase db push` and the admin release, staff do not close distributors, because the live admin's close has no forfeit preview.
- **Success signal.** In CI, the whole Phase 1 and Phase 2 pgTAP suite passes against the final migration set; after the push, staff resend one old email and record one test-free read (open an existing distributor order and its invoice) in production; `/version.json` on both apps; `check:auth` updated for the new grants and passing; an anonymous call to a new function refused; one supermarket invoice PDF generated on the hosted proof stack; on that stack, each of the six new emails sent through `send-notifications` to a test address and received.
- **Way back.** Redeploy the previous functions and roll the Workers back; repair the database with a forward migration. Nothing in `sm_*` or the payout tables is dropped. While `invoice-pdf` is rolled back, supermarket PDFs wait in `sm_pdf` and are retried after it is redeployed.
- **Restore from backup** (adds to §8): supermarket PDFs are not in the backup; re-make each current one with `issue_sm_invoice_copy`. Also move `private.sm_account_ref_seq` forward, and before reopening, check every distributor payout since the backup against the bank statement, re-entering any payout that was sent, so a distributor is not paid twice. Before any supermarket work or payout after a restore, re-enter every supermarket order, delivery, return, payment, refund and write-off made since the backup, from the invoices sent, the delivery notes and the bank statement, and check each account's balance against them.

### S14. Additions to the main architecture

When Phase 3 is built, these go into `docs/ARCHITECTURE.md` in the same pull request. **Applied** in `docs/ARCHITECTURE.md` v18, `CLAUDE.md` and `docs/DESIGN.md` with the owner's approval of 5 December 2026.

| Section | Addition |
|---|---|
| Intro | Phase 3 adds supermarket orders in the staff admin and distributor earnings in the portal (this file) |
| §2 System context | Staff admin › Supermarkets; portal › My supermarkets |
| §3 Repository layout | Part S (Supermarkets and distributor earnings); `apps/admin/src/supermarkets/`; `apps/portal/src/supermarkets/` |
| `CLAUDE.md` | The distributor access rule gains supermarket shares, branches, payouts and their payout account; both route lists gain §S9 here |
| §5.5 Bank account lock | Supermarket invoices follow the same rule (§S6.1 here) |
| §8 Backups | §S13.1 restore additions |
| §11.1 Daily check | The admin queues in §S11 here, and the weekly bank-to-payout check |
| §5.1 Profile changes | Charis phones the trusted number (§S6.5 here), not the number on file; after the close-and-reopen for a lost mailbox, if the distributor has forfeited shares from that close, run Restore shares |
| §5.5 Bank account lock, "account details never go in emails" (and the same line in CLAUDE.md) | Exception: payout emails show the last four digits of the account paid (**Decision**, 4 Dec 2026) |
| §4.2 Actions with lasting effect | Gains the Phase 3 actions listed in DESIGN §S1 here |
| DESIGN §4 and §9 | The confirmation row gains the Phase 3 actions (DESIGN §S1 here), approved by the owner on 5 Dec 2026 |
| §9 Email content | The rule that the app's text never states an amount gains one exception: the payout email states the amount sent and the last four digits of the account (**Decision**, 4 Dec 2026) |
| §7 Removing personal data | Also replace a removed distributor's `payout_accounts` and `payout_account_history` fields and `trusted_phone`, and the `phone_number_called` and `trusted_phone_at_record` numbers on `distributor_payouts` (owner, 6 December 2026); keep `distributor_payouts.account_snapshot` (a business record of money sent) with the number cut to its last four digits, for that person's rows only. Supermarket contacts (`sm_accounts` contact name, phone, email, and the account snapshots on orders) are replaced the same way when a supermarket asks; invoices keep the business name |
| §4.1, §4.2 Routes | §S9 here |
| §5.3 Access rules | §S7 here |
| §6 Data model | §S4 here; the two shared number sequences |
| §7 Functions | §S8 here; §7.4's reference rule now spans `sm_payments` |
| §9 Notifications | §S11 here |
| §13 Build order | Stage 9, Phase 3 (§S13 here) |
| §14 Decisions | §S15 here |

### S15. Decisions

Decided by the project owner, 4 December 2026 (PRD §S11, §S12):

| Decision | Where |
|---|---|
| Supermarkets have no login; staff enter everything | §S7 |
| Distributor share = supermarket price − distributor price, the same for everyone | §S5 |
| A share is due only when the invoice is paid in full (or more) | §S5 |
| A supermarket price list; no per-order prices or discounts | §S4.1, §S6.1 |
| No payment terms or due dates | §S5 |
| Short deliveries and returns change the invoice and the share | §S6.1 |
| Billing per account: each branch, or head office | §S4.1 |
| A branch is the Phase 2 outlet | §S4.1 |
| Every order has a delivery charge, Charis's cost, not on the invoice; Charis sets the distributor's part (suggested half), taken off their share | §S6.2 |
| The distributor link is per branch | §S6.3 |
| Overpayments are handled by hand (revised 4 Dec 2026: the extra is the account's credit, below) | §S6.4 |
| Returns after a payout come off the next payout, with the reason | §S5 |
| Distributors keep their payout account in the portal; staff phone before every payout | §S6.5 |
| Payments can be recorded before delivery | §S6.4 |
| Distributors see totals, statuses, margin, delivery part and share; no supermarket contacts or payment details | §S7 |
| One invoice number series for both kinds of customer | §S4.2 |
| All Phase 3 documents live in Part S (Supermarkets and distributor earnings) | this file |

Decided by the owner on 4 December 2026, answering the review of PR #26 (PRD §S11, §S12):

| Decision | Where |
|---|---|
| A share is due when the money received covers the invoice (paid in full or above), before or after delivery | §S5 |
| Payments are recorded only once the money has arrived; removing one after a payout claws nothing back | §S5, §S6.4 |
| An overpaid order completes; the extra is the account's credit, refunded or applied to another of its orders | §S5, §S6.4 |
| A wrong price: orders are never re-priced (revised 5 Dec 2026) | §S6.1 |
| Closed or unlinked distributors are not paid; their unpaid shares are forfeited to Charis | §S6.3 |
| The Phase 3 branch link and the Phase 2 outlet link are separate | §S4.1, §S6.3 |
| Sign in again to change the payout account or phone; staff phone the trusted number; changes always emailed; no second approver | §S6.5, §S11 |
| A payout email shows the last four digits of the account paid | §S11 |

Decided by the owner on 5 December 2026, answering the second review (PRD §S11, §S12):

| Decision | Where |
|---|---|
| Shares forfeited by a mistaken or procedural close can be restored after reopening, with a reason | §S6.3 |
| A new phone becomes trusted only when staff check it and mark it, with a reason; emailed | §S6.5 |
| An unpaid debt can be written off with a reason; the distributor is not paid on it | §S6.1 |
| Unlinking a branch forfeits the old distributor's unpaid shares on it | §S6.3 |
| Distributors never owe Charis; a return after a payout comes off the next payout, else settled by hand (revised 5 Dec 2026) | §S5 |
| The money and access rules first written as Proposed are confirmed | PRD §S12 |
| A branch unlinked by mistake can have its forfeited shares restored, like a mistaken close ("A") | §S6.3 |
| Restoring after a mistaken close also gives the distributor to unpaid orders entered for their branches during the closure | §S6.3 |
| A payout already sent is always recorded (closed distributor, no trusted number, another number, no saved account); no exception queue; mistakes corrected with a reason (revised 5 Dec 2026) | §S6.5 |
| No moving, re-pricing or reopening orders; no adding goods after money is recorded; no cancelling after delivery | §S6.1 |
| Orders given back by a restore carry the distributor's part that staff type for each order, with no default (changed by the owner, 6 December 2026; it was half the delivery charge, filled in for staff to confirm or change) | §S6.3 |
| The Phase 1 two-step confirmation is extended to the Phase 3 money actions (DESIGN §S1) | DESIGN §S1 |

Decided by the owner on 5 December 2026, on the build review of PR #27 (PRD §S11):

| Decision | Where |
|---|---|
| After a short delivery or return, the distributor's part counts only up to the new margin; the share is ₦0, "limited to your margin" | §S5, PRD §S6.6 |
| Mark delivered is allowed straight from Invoiced and sets the delivery date to the day delivered | §S6.1, PRD §S6.1 |
| Adjustments are ticked on the payout screen; staff untick one only to record money already sent without it, and it stays owed | §S6.5, PRD §S6.7, DESIGN §S2.6 |
| The builder's choices listed in PRD §S11 (payout methods, the payout corrected email, tile names, screen-only phone tick, password re-sign-in, payouts never clawed back, only fully paid shares offered, the pinned account, cancel and line-change guards, the typed amount kept with a warning after a stale refusal, typed-account flag, zero-line correction, an unticked adjustment not recovered without a later payout, "Another bank", one use per cheque) are accepted | PRD §S11 |

Decided by the owner on 5 December 2026, follow-ups to the Phase 3 build:

| Decision | Where |
|---|---|
| A payout email names the method actually used (bank transfer, cash or cheque); the last four digits of the account only for a bank transfer, also in the corrected and voided emails | §S11 |
| A payout account the distributor is typing survives a password reset: never on the server before Save, cleared once saved or abandoned | §S6.5 |
| Staff void a whole payout with a reason; it stays visible as voided with its reason; its shares become due again; a closed or unlinked distributor's shares stay forfeited | §S6.5, §S7 |
| A payout correction that would leave no share is refused on screen and in the database; the message tells staff to void the payout instead | §S6.5 |
| No email about forfeited shares when a distributor is closed or unlinked, or an order is written off | §S11 |
| A held return adjustment can be marked "Settled by hand" by staff with a note; it is then no longer owed; the note is staff only and the distributor sees it as settled | §S4.3, §S5, §S6.5 |

Decided by the owner on 6 December 2026, answering the review of PR #39:

| Decision | Where |
|---|---|
| A payout is voided only with a reason and the tick (revised below, round 2) | §S6.5 |
| (Revised below, 6 December 2026: settlements can now be undone, and the lock lasts only while a settlement is active.) "Settled by hand" cannot be undone; an order with a settlement can never be made owed again: voiding or correcting a payout covering it, and voiding one of its returns, are refused with a plain message beside the action; the settle panel says "This cannot be undone." | §S6.5, DESIGN §S2.3, §S2.6 |
| The typed payout account is saved as it is typed, on the device, for at most 1 hour from when typing started, and cleared on Save, Go back and sign-out | §S6.5 |
| The payout voided email is neutral: "Charis withdrew the payout of ₦X {method}, dated {date}. See Payouts in your account for the reason." | §S11 |

Decided by the owner on 6 December 2026, answering review round 2 of PR #39:

| Decision | Where |
|---|---|
| Void needs a reason and the tick "{distributor name} did not receive this money". This covers money that never went out, and money that went to someone else. In both cases their shares become due again. If the money went to someone else, staff recover it outside the app. Money the distributor did receive cannot be voided (revised below: the tick is replaced by a choice) | §S6.5 |

Decided by the owner on 6 December 2026, in the lead's session: "make sure no time the records show to the distributor we owe them when we dont.. we need to be able to edit records when we need to." These revise the two tables above where they differ.

| Decision | Where |
|---|---|
| **Void, then choose.** Voiding a payout record needs a reason, and staff choose what happens to its shares: "{name} did not get this money": the shares become due again (today's behaviour with the tick); or "{name} got this money; the record was wrong": the payout record is removed, and its shares stay settled, so the distributor never sees them as owed. This choice replaces the single tick | §S6.5 |
| **Settled outside the site, with undo.** Staff can mark any share "Settled outside the site" with a note, for example paid another way, or waived; this covers a due share as well as a held negative adjustment (the earlier "Settled by hand"). A settled share never shows as "Due to you", and it drops out of payouts and the admin due tiles | §S4.3, §S5, §S6.5 |
| Staff can undo any settlement with a reason. Undoing it removes the lock that settlements put on voiding or correcting a payout and voiding a return. Every change is kept in the history (audit events), and settlement rows are never deleted: they carry an undo marker | §S4.3, §S6.5 |

Decided by the owner on 6 December 2026, on the supermarket's documents: "we will provide what ever number is needed for the supermearket", "no delivery note", "we can have a reciept...", "TIN, we will input that when needed. our ADMIN can save that to the system if we have one." and "Charis's TIN only" (§S4.2, §S6.1, §S8; PRD §S11).

Choices made for those documents (6 December 2026), which the owner can change:

- **The receipt is made on request, not stored.** Invoice PDFs are stored because a sent invoice must stay exactly as sent while money is owed against it; a receipt only restates payments already recorded, and it is refused the moment those records stop showing "paid in full". Making it on request avoids a second stored file, fingerprint, remake path and out-of-date rule.
- **The receipt prints the TIN saved now; an invoice prints the TIN saved when its version was issued.** A receipt is a new document each time; an invoice version is a snapshot.
- **A TIN change does not make copies out of date**, matching the other seller details (legal name, RC number, address, contact), which are copied when the order is entered and never mark copies out of date. Only the bank account and the money received do, and now the LPO number, because the supermarket matches the invoice to its own order by it.
- **No receipt for an overpaid order, or one with a refund or credit moved out**, to keep the receipt's payments adding up to the invoice total (keep it simple).
- **The LPO number is "LPO number" on the PDFs** (the admin field says "Supermarket's order number (LPO)"), and "TIN: …" sits under the RC number in the seller's block.

Choices made in this document for the records edit (6 December 2026), which the owner can change:

- **One formula.** Owed = earned − paid out − settled, with earned (for a forfeited or not fully paid order) capped at paid out + settled, so a settlement counts like money paid. The `record_payout` cap is share − paid out − settled. The database still accepts a payout of a share that is not yet due (decided 5 December 2026), so the cap is the unpaid, unsettled share rather than the amount due; the screen offers only due shares.
- **A settlement takes the whole current amount owed**, positive or negative, never a typed amount. It is stored as `amount_kobo` above zero with a `kind` column (`share` or `adjustment`), so the rows from before the change keep their meaning without being rewritten, and the live admin, which reads `amount_kobo`, still shows a positive amount.
- **The lock covers both kinds of void.** A payout with any order holding an active settlement cannot be voided either way, or corrected, until the settlement is undone; the same lock now also refuses cancelling a settled order and changing its delivery charge (as a payout already does), so a settled share never turns into an adjustment.
- **An undo is refused** (`undo_later_first`) when it would show more than the share as owed; staff undo the later settlement first.
- **"Got this money" sends no email**, because nothing changes for the distributor except the record. A settlement and an undo send no email.
- **The portal after a "got this money" void.** The payout leaves Payouts and "Paid to you", and is not listed as withdrawn while all its settlements are active (see the partial undo below). Payouts gains a "Settled outside the site" list (`my_settlements`, giving the date of the payout it was recorded as), My supermarkets says "Also ₦X settled outside the site" under Paid to you, and the order says "Settled outside the site: ₦X". If every settlement from that void is undone, the payout reads as an ordinary voided payout with its reason.
- **New names, old ones kept.** `void_payout_outcome`, `settle_sm_order`, `undo_sm_settlement` and the view `my_settlements` are new; `void_payout` and `settle_sm_adjustment` keep their signatures and behaviour; `my_sm_shares.settled_kobo` keeps its meaning (adjustments settled, now active only), and `settled_outside_kobo` is added at the end, as are `admin_sm_orders.settled_kobo` (signed) and `admin_sm_payout_history.kept_money`. The refusal code `settled_by_hand` is kept.
- **Event names.** `share_settled`, `adjustment_settled` (as before), `settlement_undone`, and `payout_voided` with `kept_money`.
- **Forfeit figures count settlements.** The close preview (`admin_sm_forfeit_preview`, `sm_unpaid_forfeitable`), the unlink figure in `set_branch_distributor` and on the admin branch screen, and the forfeited amounts in `admin_sm_unlinks` and `admin_sm_closes` use share − paid out − settled (active settlements, floor 0), so a settled share is never shown or recorded as unpaid or forfeited.
- **`kept_money` counts active settlements only.** After every settlement from a "got this money" void is undone, staff see an ordinary "Voided" payout. When only some are undone, staff see "Voided: they kept part of it" (`kept_part_undone`).
- **A partial undo shows the payout to the distributor.** Once any settlement from a "got this money" void is undone, the payout is listed in `my_voided_payouts` with its reason, so the distributor sees why a share is due again; `part_settled` adds "₦X of this is still settled outside the site (listed above), so only the rest is shown again under My supermarkets.", where ₦X is `settled_kobo` (the share settlements still active, between ₦0 and the payout total), or "Part of this payout is still settled outside the site (listed above), so only the rest is shown again under My supermarkets." when that is ₦0 (owner, 6 December 2026). The lines still settled stay under "Settled outside the site". I chose this over a note per line because the reason belongs to the payout, and one card says it once.
- **Undo warnings.** Every undo says the distributor is not emailed; an undo of a settlement made by a "got this money" void also says the payout will show to the distributor as voided, with its reason, and asks staff to tell them.
- **Two payouts on one order.** The Void panel says: if an order is in two payouts, void the one the distributor did not get before the one they got (a "got" void settles the order, which then locks the other payout).
- **Admin share words.** A share only settled reads "Settled outside the site"; one partly paid out and partly settled reads "Paid out, part settled outside the site" (order page, Orders list, distributor page).

Choices made in this document, which the owner can change: a cancelled prepaid order refunds in the same step; existing distributors get their trusted number from staff before their first payout; the duplicate-name rule ignores case, spaces and punctuation; "this week" is today to today + 6; every "did not get this money" void emails the distributor (the existing "Payout voided" email, no new email type); voided payouts reach the distributor through a separate view, `my_voided_payouts`, so an older portal never shows one as paid (the original of a corrected payout is left out); `tests/auth/local.ts` reads the mailbox address from the stack it runs on (`MAILPIT_URL` from `supabase status`), so tests can run on an isolated stack; the kept copy of a typed payout account remembers whether the "sign in again" step was open, so a reset returns the distributor to it; Go back empties the form; the kept copy is removed when every field is empty and that step is closed; the refusals for a settled order are shown in place of Correct, Void and Void return, not only after a refusal.

Technical choices made here, which the owner can change:

| Choice | Why |
|---|---|
| Separate `sm_*` tables rather than adding supermarkets to Phase 1 `orders` | The two cycles run in opposite orders (pay first vs deliver first); one table would weaken Phase 1's status rules |
| Adjustments are worked out, not stored | One source for what is owed; nothing to keep in step |
| Supermarket prices in their own table | Distributors can read Phase 1 prices; supermarket prices stay admin only |

---

## Part F: For distributors, For supermarkets and Ask Charis

Covers the website's For distributors and For supermarkets pages, Ask Charis on every website page, and the staff admin's Website answers section. Built as Phase 4. Its sections are numbered §F1, §F2 and so on; a § number with no letter is a core section of this document.

**Status:** Draft v40, 6 December 2026. v40: the Distributors limit takes its own lock and is tested with two saves at once; test answers avoid the Distributors topic. v39: "shops in Lagos near me" corrected; words compared as sets; topics named for the three Charis answers. v38: after the thirty-seventh review round (the team's choice under the owner's "answer all your own questions"): a 7th Distributors answer that is on is refused, so none drops silently off the For distributors page; the 200-character test split from the 60-character shop search; more known limits and read-through questions; local admin test runs one project at a time. v37: after the thirty-sixth review round (the team's choice under the owner's "answer all your own questions"): "what do you charge", "how much would" and "how much do I pay to register" recorded as known limits (staff see them in the weekly look); the long-number message names dates; no_long_numbers is a database constraint too; the recorded flag always follows its rule; the animation check lists every animated element; PR 2 regenerates the database types. v36: after the thirty-fifth review round (the team's choice under the owner's "answer all your own questions"): a timed-out shop search shows the failed-search answer everywhere; See all shops' place named; Contact us and Where To Buy hidden on their own pages; more known limits; the menu check and the 200-character cut pinned. v35: after the thirty-fourth review round (the team's choice under the owner's "answer all your own questions"): other forms of the joining words; a failed shop search has its own state; the button lift clears every main button in view; three answers Charis must supply are a launch gate; a cookie hand check. v34: after the thirty-third review round (the team's choice under the owner's "answer all your own questions"): "long" counts again (ignoring it broke delivery-time questions), and approval, registration and payment-time questions are a known limit until Charis supplies an approval time; Dismiss all names its choice and starts at 30 days; the area sentence; the small-word fixture; searches one at a time tested. v33: after the thirty-second review round (the team's choice under the owner's "answer all your own questions"): billing words stop the price answer; "long" ignored in matching; "which supermarket sells" reaches Where To Buy; the menu check names its block. v32: after the thirty-first review round (the team's choice under the owner's "answer all your own questions"): membership and fee words are joining, receive is earnings; the menu breakpoint checked against Header.css; a town with no shops named alone; focus kept in the phone box tested; the lift has no transition; a refused Write an answer keeps its row; monthly counts at the month's last weekly look. v31: after the thirtieth review round (the team's choice under the owner's "answer all your own questions"): town names as on Where To Buy; the cap re-check only for a new key; separators between digits; a named menu breakpoint the tests read; the timing remedy by cause. v30: after the twenty-ninth review round (the team's choice under the owner's "answer all your own questions"): no run of 8 or more digits in answers (the bank lock); every state the box names is "{state} State"; the suggested-order checks only for answers that end up on; the Suggested column for answers that are on; the existing pgTAP lists named; what the box-to-admin tests cover; the release way back. v29: after the twenty-eighth review round (the team's choice under the owner's "answer all your own questions"): search counts in every row that searches; a `recorded` flag asserted per row; a state named "{state} State" as Where To Buy does; the tie comparator; two more cache and POST tests. v28: after the twenty-seventh review round (the team's choice under the owner's "answer all your own questions"): text fields trimmed and a blank answer refused; search counts defined for every worked example and the over-6 order spelled out. v27: after the twenty-sixth review round (the team's choice under the owner's "answer all your own questions"): shortened tries drop the shop words (no search when only they are left); launch step 9 order in one line; the timing edit's owner; Website answers in personal-data removal; more known limits. v26: after the twenty-fifth review round (the team's choice under the owner's "answer all your own questions"): launch step 9 order and stop in the main checklist; 9c's real check; a page's own button hidden in the box on that page; the seeded-phrase test wording; more known price limits; a double-clicked Save; the PH tie order. v25: after the twenty-fourth review round (the team's choice under the owner's "answer all your own questions"): wider price forms (`for`, `at`, `from`, after a colon); payment words stop the shop search and `my order` is not a price question; launch step 9 in three parts; the one real launch question named as the only production write, with a stop if it fails; fixed `search_path` on every function; a 768px check of both pages; more known limits. v24: after the twenty-third review round (the team's choice under the owner's "answer all your own questions"): a real unmatched question sent from the box at launch; the portal footer switch on only after the domain moves; the PH row's one search; the year-style price case; platform logs named where the app says what it keeps. v23: after the twenty-second review round (the team's choice under the owner's "answer all your own questions"): launch checks in production as Phase 2 did, with no standing hosted stack; "supermarket" stops the shop search; the joining answer offers Distributor sign in; request logs in the privacy record; settled sweeps, the admin list filters and the box's requests on About Us in the tests; two save cases; more known limits. v22: after the twenty-first review round (the team's choice under the owner's "answer all your own questions"): "be a distributor" excluded from both price rules; 10-minute window in §F4; more PR 2 rule tests; the cleanup bypass named; the count-only shape; one more known limit. v21: after the twentieth review round (the team's choice under the owner's "answer all your own questions"): registration questions reach the joining answer; "be a distributor" is not a price question; tie order corrected in two examples; the worked-examples fixture checked against the seed; `answer_key` trailing run; the 10-minute edit window. v20: after the nineteenth review round (the team's choice under the owner's "answer all your own questions"): `record_unanswered` for signed-out callers only; no test write in production; the unanswered list returns one JSON value with the top 500; a gone row on Write an answer; more tests named; one more other way. v19: after the eighteenth review round (the team's choice under the owner's "answer all your own questions"): both Where To Buy Become a distributor links in the build map and tests; website colour tokens global; a count-only admin home call; no table grant on unanswered questions; the place normaliser named; real-phone and timing checks before launch. v18: after the seventeenth review round (the team's choice under the owner's "answer all your own questions"): staff opening the list deletes old questions again; no table policy on unanswered questions; the plain price refusal; every Where To Buy Become a distributor to `/distributors`; worked examples corrected; five admin functions in the tests. v17: after the sixteenth review round (the team's choice under the owner's "answer all your own questions"): one deletion rule (at the next question; the stop deletes old rows too); the admin list is a function that reads the clock; the list-full count is of rows not yet old; delivery and resell words stop the shop search; wider price forms; dismissals not audited; fixed seed ids; launch hand checks. v16: after the fifteenth review round (the team's choice under the owner's "answer all your own questions"): the 90-day check uses `first_at`, with deletion at the next question only; "cost" ignored in phrase matching; Did you mean is recorded for staff and offers Contact us; the menu-fit fallback; earnings terms before invites; test isolation for the seed. v15: after the fourteenth review round, with the team's choices under the owner's "answer all your own questions": 90 days counted from first asked; more joining words; the earnings phrase that caught delivery questions removed; the text-rules check runs in test:auth; the earnings terms a launch step. v14: after the thirteenth review round: starting answers within the 600 limit and checked for it; the matching tests run on the seeded answers from the local stack and the text rules share one fixture with pgTAP; the overlap check sweeps the scroll and the lift clears the button in view; the Questions load on mount. v13: after the twelfth review round: the visitor privacy record moved here from `docs/TERMS.md` (the distributor terms stay as they are, and their portal test passes again); the overlap check limited to each page's main buttons, as PRD FR-43 says; the box skips phone and email texts before sending; narrower quantity words; the header's menu rules only move to 1024px; where the matching and footer tests live; the 100 boundary tests. v12: after the eleventh review round: "active" is buy-and-resell wording only (owner); every seeded phrase reaches its own answer; search tries capped at exactly 6; delivery words by stem; Write an answer for a gone row; scores compared exactly; the portal footer links behind the launch switch; the menu-fit gate in PR 1's Done when; test isolation stated as CI's per-project stacks. v11: after the tenth review round, with the owner's answers (free to register; per/each of 100 or more is a price; measure the menu first; the portal strip unchanged): "Charis" and "foods" ignored in matching; joining-cost questions reach the staff answer; cost questions about buying ask price first unless they say where or find; the phone box closes on in-site links; built-in answers use the button keys; test isolation, second-factor and revoked-session callers, threshold edges; the privacy gate covers the box line. v10: after the ninth review round: shortened place tries need an exact match; a place without "in"; a stale copy refreshed before answering; time limits on every wait; bare numbers next to price words refused; the admin home clears old questions; Restore this version dropped (keep it simple); the phone menu below 1025px (owner). v9: after the eighth review round, with the owner's answers (price answer's supermarket line, the For distributors exception confirmed, prices blocked and quantities allowed, the flood limit accepted): one word split for steps 2 and 3, the fallback shops answer, one-shop wording, delivery-cost questions, show_products kept, button keys, the count source, the rolling hour, and more tests. v8: after the seventh review round: the shop search drops generic words, splits on commas, skips repeats and answers only towns, states and areas (no shop-name answers, as PRD FR-44); one clock for unanswered questions; ₦ with a number is a price word; the supermarket-pay earnings rule needs me, my or we; restore a version from History. v7: after the sixth review round: the shop search before the price check, and a simpler price rule; See all shops uses the place that matched; pills refresh too; suffix price forms; the overlap check in PR 3 with set positions; `private.clock_now()`. v6: after the fifth review round: the box refreshes on Send too, waits for answers before matching, tries each part of a place, and more earnings and quantity words; answer buttons on the For distributors page; the portal's own sign-in switch; database-side cuts and limits; named concurrency and cache tests. v5: after the fourth review round: a cheap, mostly lock-free `record_unanswered`; exact question first; place names searched as typed; answers fetched past the browser cache; tests that make their own shops; the owner's answers (Ask Charis's Become a distributor to `/distributors`, the 90-day wording kept). v4: after the third review round: sign in also in the footer at launch (owner, 6 December 2026, "Footer only" for sign in, in the Where To Buy restyle's session); the portal's header and footer follow the website; matching for "near me", place-plus-distributor questions and "how much do I pay"; answers refresh after 5 minutes; locks, RLS and admin wording. v3: the header menu gains Distributors and Supermarkets with no sign-in link (owner, 6 December 2026: "it should be distributor and supermarkets there thats it"); matching, loading, unanswered and monitoring rules tightened after the second review round. Written after the owner answered PRD §F12 ("Accept all suggestions", 6 December 2026). v2: the owner's answers after the five-reviewer review the same day (lead time stays at least 7 days, the For distributors questions are live, footer-only links, the starting answers, the privacy line and the new styles approved), and exact rules for matching, prices, unanswered questions, abuse and release. Built in three pull requests (§F8).

---

### F1. How the parts connect

- **The two pages** (`/distributors`, `/supermarkets`) are ordinary routes in `apps/website`, written in React like the other pages and built from the website's own components (DESIGN §F2.1a). For supermarkets reads nothing from the database. For distributors reads the answers once, for its Questions section (PRD FR-40), through the same loader Ask Charis uses.
- **Ask Charis** is a component in `apps/website` shown on every website page. When a visitor opens it the first time, it calls one public database function for the answers, `website_answers()`. Matching runs in the browser. A question that names a place calls the existing public `search_outlets` (Phase 2). A question nothing matches is sent to `record_unanswered(q)`.
- **One loader:** `loadWebsiteAnswers()` in `apps/website/src/components/AskCharis/answers.ts` fetches once per page load (again after a failure, §F6.3) and shares the result between the box and the For distributors page.
- **Staff** manage answers in a new admin section, **Website answers**, through `save_website_answer` and read them through admin views, as Phase 2 does for outlets.
- No AI service, no new library, no background job. The only new pieces are one table of answers, its append-only history, one table of unanswered questions, seven functions and two views (§F2 to §F5).

```mermaid
flowchart LR
  V(["Visitor"]) --> W["apps/website: pages and Ask Charis"]
  W -- "website_answers() (anon, GET)" --> DB[("Supabase")]
  W -- "search_outlets(q) (anon, Phase 2)" --> DB
  W -- "record_unanswered(q) (anon)" --> DB
  S(["Staff"]) --> A["apps/admin: Website answers"]
  A -- "save_website_answer, dismiss_unanswered (admin)" --> DB
```

### F2. What changes where

| Place | Change | PR |
|---|---|---|
| `apps/website/src/screens` and `components` | `DistributorsPage`, `SupermarketsPage`; routes in `App.tsx`; the Questions section of `DistributorsPage` is added in PR 3 | 1 |
| `apps/website/src/components/Header` | **Superseded** by core DESIGN §4 (6 and 7 December 2026: dropdown menu, phone menu below 1200px). Phase 4 history: desktop and phone menus become Home, Our Products, About Us, Where To Buy, Distributors, Supermarkets, then Get In Touch; no sign-in link, and no Become a distributor (removed by PR #49); the phone menu shows below 1025px (only Header.css's menu rules move from the 649px block to a 1024px block: `.header__right` and `.header__searchBar` hidden, and the `.header__menuIcon`, `.header__menuItems` and `.header__menuItem` rules; the logo size, width, padding and margin rules stay at 649px; owner, "Phone menu below 1025px"). DESIGN §4's menu line changes to match | 1 |
| `apps/website/src/components/Footer` | Company gains Distributors (`/distributors`) and Supermarkets (`/supermarkets`) after Where To Buy; nothing else changes (PRD FR-42) | 1 |
| `apps/website/src/components/ContactUs` | the line "New to Charis? Read about becoming a distributor" under the switch, to `/distributors` | 1 |
| `apps/website/src/components/WhereTo/WhereTo.tsx` | both Become a distributor links, in the no-shops state (line 102) and in the note at the foot of the page (line 454), go to `/distributors`; the page's other links are unchanged. Agreed with the Where To Buy restyle (PR #49), which does not change these | 1 |
| `apps/website/src/components/WhereTo/WhereTo.css`, `apps/website/src/index.css` | the colour and size tokens (the custom properties only, `--*`: `--charis-yellow`, `--charis-cream`, `--charis-brown`, `--text-strong`, `--text-body`, `--border`, `--radius-pill` and the other `--*` lines of the `.whereTo` block) move from `.whereTo` to `:root`; the block's other rules (font, colour, background, `overflow-x`) stay on `.whereTo` in `WhereTo.css` (only the `--*` lines move to `:root` in `index.css`), same names and values, so the new pages and Ask Charis can use them; Where To Buy looks the same (the team's choice under the owner's "answer all your own questions") | 1 |
| `apps/website/src/distributorSignUp.ts` | adds `portalSignIn` beside `portalRegister` | 1 |
| `apps/website/src/components/ContactUs`, `WhereTo`, `Home`, `AboutUs` | `data-bottom-cta` on Contact's Send for each form, Where To Buy's Search, and the Home and About Us hero buttons (DESIGN §F3.1) | 3 |
| `apps/website/src/aos.ts` | unchanged; the new pages use `useAos()` on the items DESIGN §F1 lists only, and each page's CSS has the reduced-motion rule PR #49 gives Where To Buy, scoped to the page's root and with `!important`, which AOS's own two-attribute selectors need: `@media (prefers-reduced-motion: reduce) { .distributorsPage [data-aos] { opacity: 1 !important; transform: none !important; transition: none !important } }` (and `.supermarketsPage`) | 1 |
| `tests/e2e/website/pages.spec.ts`, `tests/e2e/website/where.spec.ts`, `tests/README.md` | the footer test that expects no Distributors link (`pages.spec.ts`, "Distributors" count 0), the header link counts (including the 800px and 1024px "header shows every link" test, which now checks the phone menu's seven items), and the three Where To Buy checks that expect the no-shops Become a distributor to go to the portal (`where.spec.ts` around lines 145, 503 and 533) change to the new links | 1 |
| `apps/portal/src/layout/Footer.tsx`, `tests/e2e/portal/layout.spec.ts` | the portal's footer copies the website's, so its Company gains Distributors and Supermarkets (to the website's `/distributors` and `/supermarkets`); its top strip keeps today's links (owner, 6 December 2026, "Leave them out"); the two new footer links sit behind the portal's launch switch with Distributor sign in, because those website pages exist only from launch step 9; its link test changes to match | 1 |
| `supabase/migrations/2026120700xx_website_answers.sql` | tables, RLS, functions, views, grants, the 12 starting answers (PRD §F8) | 2 |
| `apps/admin/src/websiteAnswers/` | list, add and edit with preview, history, questions with no answer; menu item; an admin home tile "Questions with no answer: list full", shown only when 5,000 are kept (§11 daily check) | 2 |
| `apps/website/src/components/AskCharis/` | the button, the panel, `answers.ts`, matching, live answers; and the For distributors Questions section | 3 |
| Where To Buy page top | the Where To Buy restyle (PR #49), not these PRs | n/a |

### F3. Data

#### F3.1 `website_answers`

| Column | Type | Rule |
|---|---|---|
| `id` | uuid, primary key | chosen by the client on create, so a repeated create is the same answer; the 12 starting answers use fixed ids `00000000-0000-4000-8000-0000000000NN`, NN being 01 to 12 in PRD §F8 order, and each seeded button label is stored as the key with that label in §F6.4 |
| `question` | text | required, 3 to 120 characters; unique on `private.answer_key(question)` |
| `other_ways` | text[] | at most 10, each 2 to 80 characters |
| `answer` | text | required, 1 to 600 characters after trimming, with at least one character that is not a space (`{"answer": "empty"}`) |
| `buttons` | text[] | at most 2, each one of the keys in §F6.4, no key twice (`duplicate_button`); the admin form drops "None" before saving |
| `topic` | text | one of `distributors`, `supermarkets`, `products`, `buying`, `about`, `other`; at most 6 answers that are on have `distributors` (`too_many_distributors`, §F5) |
| `show_products` | boolean | true only on the starting answer "What products do you make?": the box adds the product list under its text (§F6). Not editable in the admin: it is not one of `save_website_answer`'s fields, so an edit keeps it |
| `suggested_order` | smallint, null | 1 to 6; null when not suggested; unique among answers that are on (a partial unique index), so at most 6 are suggested. `save_website_answer` checks in this order: outside 1 to 6 is `invalid`; 6 other answers that are on already suggested is `too_many_suggested`; the number held by another answer that is on is `order_taken`. The last two run only when the saved answer ends up on, so a switched-off answer may keep a number another answer now holds and is re-checked when switched on |
| `active` | boolean | on or off |
| `version` | int | starts at 1, +1 on every save |
| `created_at`, `updated_at`, `created_by`, `updated_by` | | as other staff-managed tables; the 12 starting answers have a null `created_by` and a `created` event with a null actor, as Phase 2's seeded shops |

The main question and every other way must keep at least one word after the small words in §F6.1 are dropped (`empty_phrase`), so no phrase scores 0 of 0. Every text field is trimmed by the function before its length is checked, and a line break counts as one character (`\r\n` is stored as `\n`).

**RLS** is on for all three Phase 4 tables. `website_answers` and `website_answer_events` have one admin read policy each (`is_admin()`); `unanswered_questions` has no policy at all, so it is read only through `admin_unanswered_questions()` (§F5), which applies the 90-day rule. No table has a policy for `anon` or other signed-in people; every write goes through the §F5 functions.

- **`private.answer_key(t)`**: lower case, every run of spaces made one space, trimmed, and the whole run of `?`, `!` and `.` at the end removed, then trimmed again (so "x ?", "x??" and "x?." are all "x"). Used for `question` uniqueness and for `unanswered_questions.text_key`, so "How do I pay?" and "how do i pay" are the same.
- **`no_prices`**: `question`, every `other_ways` entry and `answer` are refused (`no_prices`) if they contain `₦`; `#` followed by an optional space and a digit (`#5,000`); `NGN` or `N`, in any case and not part of a longer word, followed by an optional space and a digit (`N5,000`, `n 12500`, `NGN12500`), or straight after a number with an optional space (`5,000 NGN`, `12500 N`); or a number next to a price word: a number (digits, optionally grouped with commas or spaces, as in `5,000` or `5 000`, each group exactly three digits and the whole number not inside a longer run of digits, with an optional decimal part, as in `250.50`; its whole-number value is compared) of 100 or more straight after one of the unit words below and a colon ("Carton: 5000"; "Phone: 0803..." is not a price), or one followed by `each`, `per`, `for`, `at`, `from` or `/` (with or without a space), or by `a` and `month`, `week` or one of the unit words `carton`, `cartons`, `pack`, `packs`, `bag`, `bags`, `box`, `boxes`, `dozen`, `bottle`, `bottles`, `tin`, `tins`, `sachet`, `sachets` or `kg` (the team's choice under the owner's "answer all your own questions") (so "12 per carton" and "10 per order" are quantities, and "5000 per carton" is a price; owner, 6 December 2026, "Block only 100 or more"), or a number of 100 or more within three words after `earn`, `earns`, `earning`, `earnings`, `margin`, `commission` or after `price`, `prices`, `cost`, `costs`, `costing`, `sells for`, `rrp` or `price:` ("Price: 5,000", "5000 per carton", "it costs 5000"). Quantities stay allowed ("minimum 10 cartons", "2 packs"; owner, 6 December 2026, "No: block prices, allow quantities"); or the word `naira` (any case). The same check is a database constraint and runs in `save_website_answer`. **`no_long_numbers`**: as with `no_prices` (a database constraint and a check in `save_website_answer`), the same fields are also refused if they contain 8 or more digits in a row once spaces, dashes, dots, slashes, commas, brackets and `+` between digits are removed (the same separators as §F3.3's visitor filter) (so a date such as `06/12/2026`, or a list of four or more numbers such as `12, 24, 36, 48`, is refused, a known limit: staff write the month as a word and lists with "and") (`{"answer": "no_long_numbers"}`, shown as "Don't put bank account or phone numbers here, and write dates with the month as a word. Bank details come only from the invoice."), so a bank account can never reach visitors outside the lock (§5.5) and staff point to the Contact page for phone numbers (the team's choice under the owner's "answer all your own questions").

#### F3.2 `website_answer_events`

Append-only history, like `outlet_events`: `id`, `answer_id`, `type` (`created`, `edited`, `switched_on`, `switched_off`), `actor_id`, `at`, `changes` (old and new values of each changed field). No role may update or delete it (`private.keep_fixed`).

#### F3.3 `unanswered_questions`

| Column | Rule |
|---|---|
| `text_key` (primary key) | `private.answer_key(text)` |
| `text` | the text as first typed, cut to 200 characters |
| `times`, `first_at`, `last_at` | counts and dates; an index on `first_at` (for the 90-day rule) and one on `last_at` (for staff's Dismiss all) |

`record_unanswered(q)`, in order:
Each call reads the time once, from `private.clock_now()` (§7), and a row counts as old when `first_at <= clock_now() - 90 days` (counted from when the text was first asked, so a text asked again and again is still deleted 90 days after it first arrived; asked again after that, it starts a new row), everywhere: here, in `admin_unanswered_questions()`, in `dismiss_unanswered_older` and in the list-full count, which counts every row still kept.

0. Cuts `q` to 200 characters (a null `q` is ignored); every later step and the key use the cut text.
1. Ignores the text if its key is shorter than 3 characters, if it has 7 or more digits in a row once spaces, dashes, dots, slashes, commas, brackets and `+` between them are removed, or if it contains something shaped like an email address (`x@y.z`).
2. Deletes old rows, but only when the oldest row is that old (one look at the `first_at` index, the oldest `first_at`), so most calls delete nothing.
3. If the key is kept already, adds 1 to `times` and sets `last_at` (a single-row update, no lock).
4. If the key is new and 5,000 rows are kept, drops it and answers `done` (no lock).
5. Otherwise takes a transaction advisory lock (`'unanswered_insert'`) only around the insert, checks the count again only if the key is still absent (a key another call has just inserted is counted, not dropped), and inserts with `on conflict (text_key) do update set times = times + 1, last_at = clock_now()`, so the same new text sent twice at once counts twice and the cap holds.

A flood of new texts therefore waits on the lock only until the list is full; after that, and for repeats, nothing waits. Detection is the list-full tile and the weekly look, which is accepted as the detection time (the team's choice under the owner's "answer all your own questions"). This is an accepted limit of a free box with no server-side rate limit (owner, 6 December 2026, "Accept it"): a scripted flood can fill the list, after which real unmatched questions are dropped until staff clear it (the list-full tile, the daily and weekly checks, Dismiss all and the stop in §F4). The anon statement timeout (§W4 "Load", one of `check:auth`'s recorded settings in §11.1; Phase 4 adds no new recorded setting) bounds any single call.

`admin_unanswered_questions()` first deletes old rows, then returns the rest, so staff never see a text more than 90 days after it was first asked. A text is therefore deleted at the next `record_unanswered` call or the next time staff open the admin home or the list, whichever is first; in a quiet spell it can stay stored, unseen, a little longer (owner, "Keep wording, accept"; no scheduled job). The weekly look opens the list, so the delay is at most about a week. The weekly look also notes if no new row has arrived in 30 days, which may mean recording has stopped working; in the first month after launch, a quiet list is checked by typing one unmatched question into the box by hand. The app stores nothing else about the visitor; the hosting platforms keep their ordinary request logs (§F9).

### F4. Access

- **Signed out (the website)** gets no table or view grant. It may execute only `website_answers()` and `record_unanswered(q)`, plus Phase 2's `search_outlets` and `outlet_places`.
  - `website_answers()` is called with GET on `rpc/website_answers`, and is `security definer`, `stable`, with `set search_path = ''` (as every Phase 4 function, checked by pgTAP on each function's `proconfig`), read only, and returns only answers that are on: `id`, `question`, `other_ways`, `answer`, `buttons`, `topic`, `show_products`, `suggested_order`. It sets `Cache-Control: public, max-age=300` on success and never on an error, as the Phase 2 functions do (it helps the `curl` check and any other caller; the website itself fetches past it, §F6.3). The website reloads the answers when its copy is more than 5 minutes old (§F6.3), so a change shows within 10 minutes, on a page left open too (up to 5 on the page plus up to 5 of shared caching; AC-45.2).
  - `record_unanswered(q)` is called with POST (a GET can't write), and is `security definer` and writes only `unanswered_questions`, under §F3.3. It answers `{ result: 'done' }` whether or not the text was kept, so a caller learns nothing. It is the only place a signed-out visitor can write.
- **Load and abuse.** The database can't tell visitors apart (the website calls Supabase directly), so the limit of 10 an hour (PRD FR-46) is kept in the browser, and the 5,000-row cap and 200-character cut bound what anyone can write. A flood can only fill the list with junk; it can't reach other data. Staff see the count and a full-list notice (DESIGN §F4.3), and the admin home shows a "list full" tile, which the daily check covers (§11), and clear it with **Dismiss all**, by age (older than 1, 7 or 30 days), or one row at a time.
- **Load:** expected traffic is a few hundred `website_answers` calls a day at most (each For distributors visit and each box opened after a page load; the website fetches past the 5-minute cache) and fewer `record_unanswered` calls; each is a small read or write bounded by the `anon` statement timeout. The Phase 2 stop below covers `website_answers` too.
- **The stop** (as Phase 2's): if `record_unanswered` is abused, the lead developer adds a migration with `revoke execute on function public.record_unanswered(text) from anon;` that also updates `check:auth`'s recorded grants and the pgTAP grant lists, and deploys it. Old rows are still deleted whenever staff open the list. The box ignores any failure of that call, so visitors see no change; staff stop getting new texts until it is granted again. If `website_answers()` has to be stopped the same way, the box shows "Ask Charis isn't available right now." (AC-43.4) and the For distributors page leaves out its Questions.
- **The list-full count** ("{n} of 5,000 kept" and the admin home tile) is the count of rows not yet old, returned by `admin_unanswered_questions()`. That is what the cap sees at the next question, because step 2 deletes old rows before step 4 counts (the team's choice under the owner's "answer all your own questions").
- **Admins** read answers through `admin_website_answers` and `admin_website_answer_events` (both `security_invoker`, `where is_admin()`; the migration grants `select` on `website_answers`, `website_answer_events` and the two views to `authenticated`, as Phase 2 does for outlets, and RLS limits the rows to admins; the pgTAP grant list names all four), read Questions with no answer only through `admin_unanswered_questions()` (§F5; a function, because the 90-day rule reads `private.clock_now()`, which admins cannot call from a view), and change data only through the functions in §F5.
- **Distributors** get nothing from these tables.
- §5.3's grants list, the §11.1 smoke check, the pgTAP grant checks (`outlets.test.sql` "a signed-out visitor can call only the two search functions", the grant list in `distributors.test.sql` (with its "only tables and views" and "only permissions on tables" lists) and `admins.test.sql`'s "only row rules" list and the signed-in function list in `safety_rules.test.sql`) and `check:auth`'s recorded grants gain the new functions (`check:auth` itself is launch work in `docs/BUILD-PLAN.md`; until it exists, the pgTAP grant lists are the grant check, and the new functions join its recorded grants when it is built). `record_unanswered` is in the signed-out list only, and a pgTAP case checks that `authenticated` cannot run it.
- **Watching it:** the uptime service gets a keyword check that `website_answers` in production returns at least one answer (§11), beside Phase 2's `outlet_places` check. It sends the publishable key as the `apikey` header, or, where the plan has no custom headers, as Supabase's `apikey` query parameter; at launch it is tested once by breaking the call. The write is proven on the local stack in two halves (PR 3's unstubbed test writes the row and reads it by SQL; PR 2's admin e2e lists, dismisses and answers seeded rows), and once end to end by hand at launch step 9; the production smoke check stays read-only, and the only check that writes is §F9's one real question at launch step 9; the `curl` of `website_answers` and the uptime keyword check are reads, and the owner's answer edits are real use, because test data never goes into production (CLAUDE.md).

### F5. Functions

Same rules as §7 and §W5: one transaction, lock first (as Phase 2's outlets, transaction advisory locks on `'answer:' || id`, on `'answer_key:' || answer_key(question)` and, when the answer is or becomes suggested, on `'answer_suggested'`, and, when it ends up on with topic `distributors`, on `'answer_distributors'`, taken in that order), check the caller after the locks, check `expected_version`, write the history, return only what the caller may read.

| Function | Caller | Does |
|---|---|---|
| `website_answers()` | anyone | §F4 |
| `record_unanswered(q)` | signed-out visitors only (`anon`; not granted to `authenticated`, so the stop in §F4 closes it to everyone) | §F3.3 and §F4 |
| `save_website_answer(id, fields, expected_version, from_text_key)` | admin | Creates when no answer has this `id` (`expected_version` null), otherwise updates (`expected_version` must match). A repeated create with the same `id` and the same fields is `done` with the saved version; with different fields it is `stale`. Checks every rule in §F3.1. Refuses a 7th suggested answer (`too_many_suggested`) and a suggested order already held by an answer that is on (`order_taken`), including when an answer is switched on with an order another now holds. Refuses a 7th answer that is on with topic `distributors` (`too_many_distributors`), because the For distributors page shows at most 6 (PRD AC-40.3); this runs only when the saved answer ends up on with that topic, after the `order_taken` check. Answers that tests create use a topic other than Distributors unless the test is about this limit. A save that changes nothing (checked first, against the current row) returns `done` with no new version and no event, so a double-clicked Save returns `done` for the second press; an update with a non-null `expected_version` for an id that does not exist returns `stale`. With `from_text_key` (Write an answer), deletes that unanswered row in the same transaction, only on a saved result (every refusal raises and rolls back, so the row stays); if the row has gone meanwhile (dismissed, or deleted as old), the answer is still saved and the result is `done`. Writes one event per save: `created`, or `switched_on` or `switched_off` when the save changes the status (with every changed field listed in `changes`), otherwise `edited`. |
| `admin_unanswered_questions(count_only boolean default false)` | admin (`authenticated`, refused unless `is_admin()`) | `security definer` (volatile), fixed `search_path`. Reads the time once, deletes rows first asked 90 days ago or more (`first_at <= private.clock_now() - interval '90 days'`; no event, as below), then returns one JSON value `{count, rows}` (one value, so PostgREST's 1,000-row limit does not apply): `count` is all rows not yet old, for "{n} of 5,000 kept", the admin home tile and Dismiss all, and `rows` is the top 500 by times asked, then newest `last_at` (the list says "Showing the 500 most asked" when `count` is larger). The list calls it; the admin home calls it with `count_only => true`, which still deletes old rows but returns `{count}` only |
| `dismiss_unanswered(text_key)` | admin | Deletes that row. Repeating it is harmless. No audit event: the row is visitor text, not a business record (the team's choice under the owner's "answer all your own questions"); the same holds for `dismiss_unanswered_older` |
| `dismiss_unanswered_older(days)` | admin | Staff's Dismiss all: deletes rows last asked `days` or more ago (`last_at <= private.clock_now() - days`, 0 to 90, anything else `invalid`), so 0 deletes them all; returns how many. The 90-day privacy deletion is separate and counts from `first_at` (§F3.3) |
| `answer_unanswered(text_key)` | admin | Returns the stored text cut to 120 characters, for Write an answer; if the row has gone (dismissed or deleted as old), returns `gone`, and the admin shows "That question has already been cleared." and goes back to the list |

**How they answer**, as Phase 2: success `{ result: 'done', id, version }`; stale screen `{ result: 'stale', id, version, by, at }`; field problems as error `invalid_fields` with a detail such as `{"answer": "no_prices"}` or `{"question": "empty_phrase"}`, `{"question": "duplicate"}`, `{"suggested_order": "too_many_suggested"}`, `{"suggested_order": "order_taken"}`, `{"topic": "too_many_distributors"}`. The shared admin client maps these to the DESIGN §F4.2 words.

### F6. Website details

#### F6.1 Matching (PRD FR-44)

In the browser, on the loaded answers. The text is cut to 200 characters first.

**Built-in answers** (price, shops, no shops, no match, can't load, answer no longer there) use the §F6.4 button keys too, so their Become a distributor follows the same rule on the For distributors page.

An empty or space-only question is ignored (DESIGN §F3.4, Empty Send).

**Pressed, not typed.** A suggested question, a "Did you mean" question or a Questions-section item shows its own answer by `id`, with no matching. If that `id` is no longer in the loaded answers (switched off since), the box says "That answer isn't available any more." with **See common questions**.

**Words.** Steps 2 and 3 use the text's plain words: lower case, every character that is not a letter, digit or `₦` becomes a space, split into words, small words kept, no plural rule (so "prices?" is `prices` and "me?" is `me`). For matching in step 4: lower case; every character that is not a letter, digit or `₦` becomes a space; split into words; drop the small words `charis`, `chari`, `food`, `foods` (the brand, in every answer), `cost`, `costs` (so cost questions match on what they are about; step 3 still sees them), `the`, `a`, `an`, `is`, `are`, `do`, `does`, `i`, `how`, `what`, `can`, `you`, `your`, `my`, `me`, `to`, `of`, `for`, `in`, `and`, `there`, `it`, `be`, `from`, `on`, `at`, `with`, `we`, `us`; then (after the small words are dropped) a word longer than 3 letters ending in `s` (but not `ss`) loses the `s`, so "distributors" matches "distributor". "The text's words" below always means this list, after the small words are dropped.

**Steps, in this order; the first that gives an answer wins:**

1. **Exact question.** If `answer_key(text)` equals an answer's main-question key, show that answer. (A main question can't hold a price, §F3.1.) If a question starts with “Where is my order” or “Where is our order” and has no exact answer, show the no-match reply with Contact us and record it under the usual rules. Skip the shop search.
2. **Shops in a place.** Only if the text has one of the shop words `where`, `buy`, `shop`, `shops`, `store`, `stores`, `stockist`, `stockists`, `sold`, `available` or `find`, is not a cost question without `where` or `find` (a text with a step 3 cost word or "how much" phrase and neither `where` nor `find` skips step 2 and goes to step 3), has none of the words `become`, `register`, `join`, `apply`, `distributor`, `distributors`, `stock`, `supply`, `supplier`, `supermarket`, `supermarkets`, `resell`, `wholesale`, `retail`, `registration`, `joining`, `sign`, `signup`, `enrol`, `earn`, `earned`, `earning`, `earnings`, `paid`, `payout`, `pay`, `pays`, `payment`, `payments`, `invoice`, `receipt`, `upload`, `transfer`, `bank` or `account` and no word starting with `deliver`, `ship`, `freight`, `courier` or `transport` (so delivery and resale questions with a place go on to staff answers; the team's choice under the owner's "answer all your own questions"), **and** has a place to try. With `in`, `near` or `around` in the text, the place is the words after the last of them; without one, the box tries the last three, two and one words of the text (small and generic words dropped, and the shop words above dropped too), as shortened tries; if no word is left, there is no search. The place is the words as typed after the **last** `in`, `near` or `around`, first split at commas ("Port Harcourt, Rivers" gives "Port Harcourt" and "Rivers"; the "whole place" is the parts joined by a space), then with other punctuation, the small words (so "me" goes) and the generic words `here`, `market`, `markets`, `supermarket`, `supermarkets`, `shop`, `shops`, `store`, `stores`, `city`, `town`, `area`, `state`, `place` and `bulk` dropped, and **no** plural rule, so "Lagos" stays "Lagos"; if nothing is left, go on to step 3. Otherwise the box tries, in order, the whole place, then each comma part, then the first three, two and one words of the first part, each cut to 60 characters and skipping any text already tried, stopping after 6 searches (when there are more than 6 candidates, the shortened one-word tries are dropped first, then the two-word, then the three-word; the whole place and the comma parts are never dropped and are tried first, in order, so a place with more than 6 comma parts searches the whole place and its first 5 parts), and uses the first `search_outlets(q)` answer that is a `town`, `state`, `area` or `choose`, where a shortened try (anything but the whole place or a comma part) counts only if the town, state or area returned, with both it and the text tried normalised as `private.norm` does (lower case, `-` and `.` become spaces, runs of spaces become one, trimmed), equals the text tried (so "New" does not match the area "New GRA"), and a `choose` on a shortened try counts only when `place.same_name` is true and that `place.text` equals the text tried (so "Port Harcourt, Rivers" and "Port Harcourt please" find Port Harcourt); at most 6 calls, one at a time. A `name` answer (a shop name) is not used: PRD FR-44 answers towns, states and areas only. That answer is read as follows:
   - `kind` `town`, `state` or `area` with `total` > 0 and `fallback` false: the shops answer, naming `place.town` and `place.state` (or "{place.state} State", or `place.area`; as on Where To Buy, a state named on its own is "{state} State" and a town is "{town}, {state}"), the count ("There is 1 shop that sells Charis Foods in …" or "There are {total} shops …"; for an area, "There are {total} shops that sell Charis Foods in {place.area}.", the area as the search returns it), up to 3 shops' names and areas, and **See all shops** to `/where?q={the text of the search that gave this answer}`.
   - `kind` `town` with `fallback` true and `total` > 0 (a known town with no shops, in a state that has some), in the box's own words: "We don't have shops in {place.town} yet. There are {total} in {place.state} State.", up to 3 of those shops, and **See all shops** to `/where?q={place.state}`.
   - `kind` `town`, `state` or `area` with `total` 0: "We don't have shops in {place.town, "{place.state} State" or place.area} yet." with **Contact us** and **Become a distributor**.
   - `kind` `choose`: "{place} matches more than one place. See them on Where To Buy." with **See all shops** to `/where?q={the text of the search that gave this answer}`.
   - anything else (`none`, `all`, `name`): go on to step 3.
   - a search that errors or runs past the 8-second budget: "Couldn't look up shops right now." with **See all shops** to `/where?q={the first place the box searched for}`; not recorded, and steps 3 to 5 are skipped.
3. **Price.** A price question gets the fixed price answer (PRD FR-44). The text is one if either:
   - it has a cost word (`price`, `prices`, `pricing`, `priced`, `cost`, `costs`, `₦` or `naira`) and is not about earnings, delivery or joining (no word starting with `deliver`, `ship`, `freight`, `courier` or `transport`, none of `become`, `register`, `registration`, `join`, `joining`, `apply`, `free`, `sign`, `signup`, `enrol`, `start`, `membership`, `member`, `fee`, `fees`, `subscription`, `becoming`, `became`, `registered`, `registering`, `applying`, `applied`, `signing`, `joined`, `started`, `starting`, `account`, `owe`, `owed`, `owing`, `balance`, `invoice`, `invoices`, `charged`, `refund` or `refunded`, and not the phrase `be a distributor`); or
   - it has a "how much" phrase (`how much is`, `how much are`, `how much does`, `how much do`, `how much for`, `how much a`, `how much per`, `how much each` or `how much one`) and is not about earnings, quantity, delivery or joining (none of the phrases `need to order`, `need to buy`, `how many`, `be a distributor`, `my order`, and none of the words `minimum`, `quantity`, `long`, no word starting with `deliver`, `ship`, `freight`, `courier` or `transport`, and none of `time`, `become`, `register`, `registration`, `join`, `joining`, `apply`, `free`, `sign`, `signup`, `enrol`, `start`, `membership`, `member`, `fee`, `fees`, `subscription`, `becoming`, `became`, `registered`, `registering`, `applying`, `applied`, `signing`, `joined`, `started`, `starting`, `account`, `owe`, `owed`, `owing`, `balance`, `invoice`, `invoices`, `charged`, `refund` or `refunded`). Delivery-charge questions so go on to staff answers; most get "Did you mean" (often including "How do I get paid…" through "how much do I earn"), and those are recorded for staff, since no starting answer covers delivery charges; a two-word form such as "how much does it cost to deliver" gets "Do you deliver to my state?" (a known limit, §F6.2).
   "About earnings" means it has `earn`, `earned`, `earning`, `earnings`, `paid`, `payout`, `make`, `money`, `commission`, `income`, `profit`, `margin`, `receive` or `receives`, or has `pay`, `pays`, `get` or `gets` together with `supermarket` or `supermarkets` **and** with `me`, `my`, `i` or `we` (so "how much does a supermarket pay me" is about earnings, but "how much does a supermarket pay for a carton" is a price question). A word that starts with `₦` ("₦5000") counts as the cost word `₦`.
4. **Staff answers.** For staff matching, rewrite an opening “sell in”, “sell near” or “sell around” as “resell in”. Do the same when it follows “can”, “could” or “may” and “I” or “we” at the start of the question. Each answer's score is the best, over its main question and each other way, of the share of that phrase's words found in the text's words (words are compared as sets, so a repeated word counts once). A phrase of one word counts only when the text has at most 2 words. If the best score is at least 0.6 and at least 0.15 above the next answer's, show that answer (and, for `show_products`, the product list under its text). Otherwise, if any answers score at least 0.4, show up to 3 of them as "Did you mean", highest first, then by suggested order (suggested answers before others), then by main question (case-insensitive, `Intl.Collator('en', { sensitivity: 'base' })`), with a **Contact us** button; the text is also recorded as in step 5, so staff see questions that had no clear answer. Otherwise go on.
5. **No match.** "Sorry, I don't have an answer for that yet.", and `record_unanswered` once for that text in this tab (§F6.3).

**Products** are the five product pages the website already has (`/product/syrup`, `grain`, `meal`, `oats`, `date`), with their names, from the website's own list, not the database.

#### F6.2 Worked examples (with the PRD §F8 starting answers; PR 3's Vitest table)

Each row makes no `search_outlets` call unless it states a number of searches; PR 3's table asserts the number for every row (0 where none is stated), and also asserts the `recorded` flag the matcher returns: true exactly when the result is Did you mean or no match and the text passes §F3.3's filters, false for exact, price, shops and confident staff answers. The flag always follows this rule, including on Did you mean rows below that don't say "recorded".

| Visitor types | Result |
|---|---|
| can I buy in bulk and resell | not shops ("resell"), no search; staff answer "Can I buy in quantity and resell?" ("buy in bulk" and "buy and resell" score 1.0) |
| where can I buy in Port Harcourt | 1 search; shops answer for Port Harcourt, Rivers |
| where can I buy in Kano (a known state, no shops) | 1 search; "We don't have shops in Kano State yet." |
| where can I buy in Surulere (when two Where To Buy towns called Surulere exist, in different states; the PR 3 test makes them) | 1 search; `choose`: "Surulere matches more than one place. See them on Where To Buy." |
| where can I buy in Port Harcourt, Rivers | 2 searches ("Port Harcourt Rivers", then "Port Harcourt"); the part before the comma: shops answer for Port Harcourt |
| where can I buy in Port Harcourt please | 2 searches ("Port Harcourt please", then "Port Harcourt"); the first two words: shops answer for Port Harcourt |
| how much do I make from a supermarket | not price ("make"); Did you mean "If I introduce a supermarket…" (suggested 3), "How do I get paid…" and "What products do you make?" (0.5 each, "make" matching), recorded |
| how much do I need to order | not price ("need", "order"); "Is there a minimum order?" (its other way "how much do I need to order" 1.0) |
| how much does it cost to buy a carton | price answer ("cost") |
| what is the price to order a carton | price answer ("price") |
| how much do distributors pay for a carton | price answer |
| how much does a supermarket pay for a carton | price answer (no me, my, i or we) |
| is it ₦5000 a carton | price answer (a word starting with ₦) |
| What are your prices? | price answer ("prices?" is the word `prices`) |
| how much does a supermarket pay me? | not price ("me?" is `me`); Did you mean "If I introduce a supermarket…", "How do I get paid…", "How do I pay?" (0.5 each) |
| how much do I pay for delivery | not price ("delivery"); Did you mean "How long does delivery take?", "Do you deliver to my state?", "How do I get paid…" (0.5 each); never a confident earnings answer |
| how much does it cost to sign up | not price ("sign"); "Tell me about being a distributor" ("sign up" 1.0) |
| where can I buy in Ikeja (stubbed: the town Ikeja, `total` 0, `fallback` false) | 1 search; "We don't have shops in Ikeja yet." (a town named alone, as Where To Buy does) |
| How much is the membership fee? | not price ("membership", "fee"); Did you mean "Tell me about being a distributor" (suggested 1) and "How do I get paid…" (0.5 each), recorded; never the price answer |
| How much do I receive per order? | not price ("receive"); "How do I get paid…" ("how much do I receive" 1.0) |
| shops in Rivers (stubbed: the state Rivers, `total` 4) | 1 search; "There are 4 shops that sell Charis Foods in Rivers State." with up to 3 rows and See all shops |
| How much do I pay to register? | not price ("register"); Did you mean "How do I get paid…" and "How do I pay?" (0.5 each), recorded; a known limit ("register" is one word in a three-word text; staff see it in the weekly look) |
| What do you charge for a carton? | not price ("charge" is not a cost word); no match, recorded; a known limit |
| How much would a carton be? | not price ("how much would" is not a price phrase); Did you mean "How do I get paid…" (0.5), recorded; a known limit |
| how do I place an order | not price; Did you mean with answers that share the word "order" (0.5 each, in the §F6.1 order), recorded; a known limit (no starting answer covers ordering; on the owner's read-through list, §F9) |
| what do you make | not price; Did you mean "If I introduce a supermarket…" (suggested 3, "make money") and "What products do you make?" (0.5 each), recorded; a known limit (on the owner's read-through list, §F9) |
| how much does it cost to register | not price ("register"); "Tell me about being a distributor" ("register", one word in a two-word text, 1.0) |
| shops PH (an alias of Port Harcourt) | one search, for "ph" ("shops" is dropped as generic): the alias returns Port Harcourt, which is rejected because a shortened try must equal the text tried; Did you mean "I own a supermarket…" ("stock my shop" 0.5) and "Where can I buy Charis Foods?" ("find a shop" 0.5), recorded; a known limit: aliases count only as the whole place ("where can I buy in PH" works) |
| how much does delivery cost | not price ("delivery"); Did you mean, in order: "How long does delivery take?" ("delivery time" 0.5, suggested 4), "Do you deliver to my state?" ("delivery areas" 0.5), "How do I get paid…" ("how much do I earn" 0.5) |
| where can I buy in New Haven (stubbed: "New" returns the area New GRA) | 2 searches ("New Haven", then "New"); "New Haven" finds nothing; "New" is a shortened try and "New GRA" isn't "New", so it goes on: "Where can I buy Charis Foods?" |
| where can I buy Charis Port Harcourt | 1 search; no "in": the last two words "Port Harcourt" match the town exactly: shops answer for Port Harcourt |
| how do I apply | "Tell me about being a distributor" ("apply" 1.0, text of one word) |
| where can I buy in {a Rivers town with no shops} (stubbed `fallback`) | 1 search; "We don't have shops in {town} yet. There are 9 in Rivers State." with 3 rows |
| is Charis sold in the market | place: nothing left once "market" is dropped, so no search; Did you mean "Where can I buy Charis Foods?" ("where is Charis sold" 0.5) |
| Is Charis halal? | no match ("Charis" is ignored), recorded |
| how much does it cost to become a distributor | not price ("become"); "Tell me about being a distributor" ("become a distributor" 1.0) |
| how much does it cost to buy a carton in Lagos | cost question without "where" or "find": price answer |
| where can I buy Charis in time for Christmas | 2 searches ("time Christmas", then "time"); place "time Christmas": no town, state or area, and shop names aren't used; "Where can I buy Charis Foods?" ("where to buy" 1.0) |
| how much does delivery take | not price ("delivery"); "How long does delivery take?" (0.67) |
| where can I find Charis at a good price in Lagos (stubbed: Lagos with no shops) | 1 search; shop words and "in", so the shop search runs first: "We don't have shops in Lagos State yet." |
| shops in Lagos (a state with no shops yet; Vitest with a stubbed result, since other tests publish Lagos shops) | 1 search; place "Lagos": "We don't have shops in Lagos State yet." |
| shops in Lagos near me | place words after the last "near": none ("me" is a small word), so no search; Did you mean "I own a supermarket…" and "Where can I buy Charis Foods?" (0.5 each, suggested 5 then 6), recorded; a known limit (Lagos is lost) |
| where can I buy Charis near me | place words after "near": none ("me" is a small word), so no search; "Where can I buy Charis Foods?" |
| stores near me | no search; "Where can I buy Charis Foods?" ("stores near me" 1.0) |
| where can I buy in bulk in Lagos | 1 search; place is "Lagos" (after the last "in"); with the search stubbed as the state Lagos and `total` 0: "We don't have shops in Lagos State yet." |
| where do I sign up in Lagos | not shops ("sign"); "Tell me about being a distributor" ("sign up" 1.0) |
| where can I get paid in Port Harcourt | not shops ("paid"); "How do I get paid…" ("how do I get paid" 1.0) |
| how much do I earn from shops in Lagos | a "how much" phrase with neither where nor find, so step 2 is skipped; not price ("earn"); "How do I get paid…" ("how much do I earn" 1.0) |
| where can I pay in Port Harcourt | not shops ("pay"); Did you mean "Where can I buy Charis Foods?" (suggested 6) and "How do I pay?" (0.5 each), recorded |
| where do I upload my receipt in Kano | not shops ("upload", "receipt"); Did you mean "Where can I buy Charis Foods?" (0.5), recorded; a known limit |
| how much is my order | not price ("my order"); "Is there a minimum order?" ("how much do I need to order" 0.67, next 0.5); a known limit: order totals are in the portal |
| how much? | not price (no word after "how much"); Did you mean "How do I get paid…" (0.5), recorded; a known limit |
| can my supermarket in Lagos buy Charis | not shops ("supermarket"); Did you mean "Can I buy in quantity and resell?", "If I introduce a supermarket…" and "Where can I buy Charis Foods?" (0.5 each, suggested first), recorded |
| which supermarkets sell Charis in Ikeja | not shops (no shop word, and "supermarket"); "Where can I buy Charis Foods?" ("which supermarket sells" 1.0) |
| is there a supermarket that sells Charis in Lekki | not shops ("supermarket"); "Where can I buy Charis Foods?" ("which supermarket sells" 0.67, next 0.5) |
| how long does approval take | not price; "How long does delivery take?" ("long" and "take", 0.67); a known limit: no starting answer gives an approval time, which only Charis can supply, so the owner adds one at the pre-launch read-through; the same for "how long does registration take" and "how long will my payment take to confirm" |
| how long does it take to deliver | "How long does delivery take?" (0.67, next 0.5) |
| how long is delivery | "How long does delivery take?" (0.67, next 0.5) |
| who pays me | "How do I pay?" ("pay" in a two-word text, 1.0); a known limit (it answers how distributors pay Charis) |
| what do distributors earn | "Tell me about being a distributor" ("distributor" in a two-word text, 1.0); a known limit |
| How much do I owe? | not price ("owe"); Did you mean "How do I get paid…" (0.5), recorded |
| I was charged ₦50,000 for order 1234 | not price ("charged"); Did you mean "How do I pay?" and "Is there a minimum order?" ("order", 0.5 each), recorded; billing questions go to staff (a starting answer for them is for the owner's read-through) |
| what is the cost of becoming a distributor | not price ("becoming"); "Tell me about being a distributor" ("what is a distributor", one word in a two-word text, 1.0) |
| where can I buy in Lekki (the search errors) | 1 search; "Couldn't look up shops right now." with See all shops; not recorded |
| what is the starting price | not price ("starting" is a joining word); no match, recorded; a known limit |
| how much are the fees per carton | not price ("fees"); Did you mean "Tell me about being a distributor" ("joining fee" 0.5) and "How do I get paid…" (0.5), recorded; a known limit |
| Lagos | no shop word, so no search; no match, recorded; a known limit (the team's choice under the owner's "answer all your own questions") |
| how much does it cost to deliver | not price ("deliver"); "Do you deliver to my state?" ("do you deliver", one word in a two-word text, 1.0); a known limit |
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
| how much does a supermarket pay me | not price ("pay" with "supermarket" and "me"); Did you mean "If I introduce a supermarket…", "How do I get paid…", "How do I pay?" (0.5 each) |
| is delivery available in Lagos | not shops ("delivery"); not price; on to staff answers, never a shops answer, and no search is made |
| can I buy in bulk and resell in Lagos | not shops ("resell"); not price; "Can I buy in quantity and resell?" and no search is made |
| how do i make money or get paid if i introduce a supermarket | the owner's own example: "If I introduce a supermarket…" and "How do I get paid…" both score 1.0, so Did you mean with both (suggested one first) and "How do I pay?" (0.5, "paid"; neither it nor "What products do you make?" is suggested, so by main question), with Contact us, recorded; intended (the team's choice under the owner's "answer all your own questions"; staff can add a joined-up answer later) |
| how do I get paid for my order | not price ("paid"); Did you mean "How do I get paid…" and "How do I pay?" ("paid for my order"; 1.0 each, neither suggested, so by main question), then "Is there a minimum order?" (0.5); never the earnings answer alone |
| how much is registration | not price ("registration"); "Tell me about being a distributor" ("registration", one word in a two-word text, 1.0) |
| is registration free | "Tell me about being a distributor" ("registration" 1.0) |
| how much does it cost to be a distributor | not price ("be a distributor"); "Tell me about being a distributor" ("become a distributor" scores 0.5, "what is a distributor" 1.0) |
| how do I sign in | "Tell me about being a distributor" ("sign in" 1.0), with its Distributor sign in button |
| join as a distributor | Did you mean "Tell me about being a distributor" (0.5; "as" is not a small word); recorded |
| login | no match, recorded; a known limit ("log in" and "sign in" work) |
| where can I buy Charis from a distributor in Port Harcourt | not shops ("distributor", so joining questions never get a shop list); "Where can I buy Charis Foods?" (1.0) with its Where To Buy button; a known limit (the team's choice under the owner's "answer all your own questions") |
| how do I return products | "What products do you make?" ("products", one word in a two-word text, 1.0) with its Contact us button; a known limit: no starting answer covers returns, so staff add one if Charis has a returns rule |
| is there a minimum order for supermarkets | "Is there a minimum order?" ("minimum order" 1.0): its answer says supermarkets agree quantities with Charis |
| how does a supermarket pay | "How do I pay?" ("pay", one word in a two-word text, 1.0): its answer ends "Supermarkets pay as agreed with Charis." |
| what do supermarkets pay | "How do I pay?" ("how do I pay" is the one word `pay` in a two-word text, 1.0); a known limit like the next row: staff can add a supermarket phrase later |
| where can I buy charis | no search (only shop words left); "Where can I buy Charis Foods?" ("where to buy" 1.0) |
| where can I buy Charis Lagos | one search, for "lagos": the state with no shops, "We don't have shops in Lagos State yet." |
| can I sell charis in my shop | "What products do you make?" ("what do you sell"); a known limit, as the next row |
| do you sell to supermarkets | "What products do you make?" ("what do you sell", one word in a two-word text); a known limit: staff can add a supermarket phrase from the list later, as a phrase here would pull "sell" questions away from products |
| how much do I earn | not price ("earn"); "How do I get paid…" ("how much do I earn" 1.0, next 0.5): the supermarket earnings answer, the only earnings answer (the team's choice under the owner's "answer all your own questions") |
| how much do I earn from a supermarket | not price ("earn"); "If I introduce a supermarket…" and "How do I get paid…" both score 1.0, so Did you mean with both (suggested one first), and no third ("stock my shop" shares no word); pressing either shows it |
| What products do you sell? | "What products do you make?" with the product list |
| is there a minimum order | "Is there a minimum order?" |
| do you deliver to Lagos | "Do you deliver to my state?" |
| what is the weather today | no match, recorded |
| call me on 0803 123 4567 | no match, not recorded |

#### F6.3 Other website rules

- **Unanswered:** the box applies the same 7-digit and email test as §F3.3 before sending, so such texts never leave the browser; sent once per text per tab (the keys of the texts already sent, `answer_key(text)` as in §F3.1, are kept in `sessionStorage` with the send times, so a reload, or the same words in a different case, doesn't send one again), at most 10 in any rolling 60 minutes (send times kept in `sessionStorage`, so they survive a reload of the tab; a text not sent because of the limit is not sent later; wrapped in try/catch so private browsing still works). Its failure is ignored.
- **Loading:** `loadWebsiteAnswers()` fetches with `cache: 'no-cache'` (so the browser asks Supabase each time rather than reusing its own copy; the header stays for the `curl` check and other callers), at most once per page load, only when the box or the Questions first need them (AC-43.6), and shares the result; it fetches again when the box is opened, a question is sent, a suggested or Did you mean pill is pressed, or the Questions shown, and its copy is more than 5 minutes old (AC-45.2). If such a refresh fails, the old copy stays in use; can't-load shows only when there is no copy. A question sent, or a pill pressed, while the copy is over 5 minutes old waits for the refresh (up to 8 seconds) and is answered from the new copy, or from the old one if the refresh fails. Every wait has an end: the answers request is aborted at 8 seconds, so Try again starts a new one; the shop searches in step 2 share an 8-second budget, after which the box shows the failed-search answer (§F6.1 step 2); while they run, a "Looking for shops…" line shows; questions are handled one at a time, in the order sent. The For distributors page fetches the answers as it mounts (through `loadWebsiteAnswers()`), shows the Questions once loaded, and refreshes them when they come into view and the copy is over 5 minutes old. A question sent before any answers have loaded waits ("Loading answers…" under it) and is matched when they arrive; it is never matched against nothing, and never recorded as unanswered while the answers are missing. It waits up to 8 seconds; after that, or on an error, the box shows can't-load with **Try again** and the For distributors page leaves out its Questions. Try again, or opening the box again, fetches once more (never two at a time). A reply after 8 seconds is ignored.
- **State:** the conversation lives in `sessionStorage` for the tab, as PRD FR-43 says. Nothing else is stored.
- **Placement:** one `AskCharis` in `App.tsx`, outside `Routes`, so the conversation stays across pages; on phones (full screen) a button or link to another page inside the site closes the box (the conversation is kept), and on desktop the panel stays open; it never covers a page button, as DESIGN §F3.1 says.

#### F6.4 Answer buttons

| Key | Label | Goes to |
|---|---|---|
| `become_distributor` | Become a distributor | `/distributors` (owner, 6 December 2026: every Become a distributor inside Ask Charis goes to the For distributors page, as Where To Buy's); on the For distributors page itself, in Ask Charis and in its Questions, `portalRegister`, as the page's own button (owner, 6 December 2026, "Yes, sign-up on that page") |
| `distributor_sign_in` | Distributor sign in | `portalSignIn` |
| `contact` | Contact us | `/contact`; not shown on the Contact page itself |
| `contact_supermarket` | Contact us about stocking Charis | `/contact?type=supermarket` |
| `where_to_buy` | Where To Buy | `/where`; not shown on the Where To Buy page itself |
| `distributors_page` | For distributors | `/distributors`; not shown on the For distributors page itself, in Ask Charis as well as in its Questions |
| `supermarkets_page` | For supermarkets | `/supermarkets`; not shown on the For supermarkets page itself, in Ask Charis as well |

PR 3 tests that each key renders that address, and that on `/distributors`, `/supermarkets`, `/contact` and `/where` the box leaves out the button for the page it is on.

### F7. Admin details

Routes `/website-answers`, `/website-answers/new`, `/website-answers/:id` and `/website-answers/unanswered` (DESIGN §F4), a menu item after Outlets, the usual staff layout and phone cards. The live preview reuses the website's message bubble styles copied into the admin (apps don't import from each other, CLAUDE.md).

### F8. Build order

| PR | Contains | Done when |
|---|---|---|
| 1 | Built on main after PR #49 (merged, bc896e4). The two pages (without the For distributors Questions), the header and footer links, the Contact line, both Where To Buy Become a distributor links (each checked by its own `href`, not `.first()`, with and without results), the global tokens (a check that `--charis-brown` resolves on `/distributors`), `portalSignIn`, the reduced-motion rule, the existing tests that change (§F2) | e2e at desktop and 375px (headless): every section and button, neither page top showing the cream band or corner pictures, the links (AC-40.2, AC-41.1, AC-42.1 to AC-42.3), the header's seven items in order with no sign-in link (the phone menu's last item keeps its label "Get in Touch"), the header's logo height and box unchanged at 800px, no side scroll at 768px on the header and on both new pages (each section in its phone layout below 1025px, except the two ways to earn, which stack as DESIGN §F2.2 says), the menu breakpoint kept in one named constant (`MENU_BREAKPOINT`, 1025 to start) that the e2e reads and a Vitest check compares, as `MENU_BREAKPOINT - 1`, with the `max-width` of the Header.css media block that sets `.header__menuIcon` to `display: flex` (failing if they differ), so the tests assert the seven items on one line at and above it and the phone menu below it; the full menu measured on one line at that width and at 1280, 1440 and 1920px (if it doesn't fit, the phone menu's breakpoint moves up to the narrowest width where the seven items fit, menu rules only, with screenshots on the PR for the owner; the team's choice under the owner's "answer all your own questions", which replaces stopping to ask), page titles, no side scroll, buttons in the page content at least 44px, only DESIGN §F1's items carry `data-aos` (the e2e asserts the exact list of `[data-aos]` elements on each page, and that none of them contains a heading or plain paragraph other than those DESIGN §F1 names) and no heading or paragraph does, nothing moves with reduced motion (`emulateMedia`), no prices, no long dashes. `tests/README.md` gains a Phase 4 table of where each AC is checked. The footer's **Distributor sign in** is built here behind one named constant in each app, off (`showFooterSignIn` in `apps/website/src/distributorSignUp.ts`, and the same in the portal's footer, since apps share no code), with tests that render each footer with it on and check the links appear in order (the Vitest render runs in development mode, so the production addresses are checked by the built-site e2e, not here) (each Footer takes the switch as a prop that defaults to the constant, rendered in Vitest with React's `renderToStaticMarkup` inside a `MemoryRouter`, in `tests/shared/footer_switch.test.ts`; no new library); the switch also controls the portal footer's Distributors and Supermarkets links; launch step 9 turns the switches on and updates the footer e2e expectations in the same change; launch step 9 turns the website's on first and the portal's only after the domain is attached (§11.1 step 9; AC-42.1's launch clause is checked then). Page buttons that can sit at the foot of the screen carry `data-bottom-cta`, and the two pages' closing blocks leave 96px below their button on phones (the overlap check itself is in PR 3, which builds the button); exactly one `h1` and no skipped heading level on each new page |
| 2 | Migration, admin section | pgTAP: every rule in §F3 to §F5 with one-over and one-under boundaries (lengths 2/3 and 120/121, 80/81, 600/601, 10/11 phrases, order 0/1 and 6/7), every `no_prices` form in each field (including `99 per carton` and `99 each` allowed, `100 per carton`, `100 each`, `1,000 per carton`, `12,500 each`, `5 000 per carton`, `10 000 a bag`, `250.50 per carton`, `5000 a pack`, `5000 for a carton`, `Carton: 5000`, `5,000 for distributors`, `5,000/carton`, `5,000 / carton` and `5,000 a bag` refused, `Phone: 0803 123 4567` (not a price, though `no_long_numbers` refuses it), `12, 24, 36, 48` refused by `no_long_numbers`, `99/carton`, `99.50 per carton`, `24/7`, `10 for a carton`, `minimum 100 cartons`, `2 packs` and `2 a bag` allowed, `5k a carton`, `A carton is 5,000`, `Cartons sell at 4500`, `Syrup: 5000`, `carton 5000 only` and `pay 5000 to start` allowed and `Call 0803 123 4567 for orders` refused (known limits: prices written with `k`, in words, after `is`, `at`, `pay` or `sell` (such as `Cartons sell at 4500`), after a product name and a colon, or before `only` are not caught, and a phone number followed by `for`, `at` or `from` is refused, a safe-side false alarm staff reword; staff are trusted and the owner reads every answer before launch), `2026/27` and `invoice #1234` refused (safe-side false alarms the team accepts; staff reword them), `price 5` allowed and `price 500` refused, `Distributors earn 2000 on every order` and `earn 5000 a month` refused (distributor earnings in naira are never shown, PRD §F5; the team's choice), `earn 50 a month` allowed), empty phrases, the suggested-order check order, duplicate questions by key, the 7th suggested, `order_taken` including switch-on, repeated and conflicting creates, stale saves, each event type written once, Write an answer removing its row, non-admin, distributor, signed-out, admin without the second factor (aal1) and admin with a revoked session callers refused with data unchanged, for all five admin functions (`save_website_answer`, `admin_unanswered_questions`, `dismiss_unanswered`, `dismiss_unanswered_older`, `answer_unanswered`) and the two `admin_*` views; `record_unanswered` repeats, empty and 2-character texts, 6 and 7 digits in a row, email texts, 4,999/5,000/5,001 rows, 89 days 23 hours (kept), 90 days and 91 days (deleted); `dismiss_unanswered_older` with 0 and 90; `website_answers()` leaving out switched-off answers and returning exactly the eight keys in §F4, setting `Cache-Control: public, max-age=300`, and `tests/auth/answers_cache.test.ts` (a real HTTP GET on the local stack, as Phase 2's `outlets_cache.test.ts`) showing the header; grants; the 12 starting answers (12 rows, 6 suggested, every field within the §F3.1 lengths, no long dash, no `no_prices` match, buttons in the list). `record_unanswered` with 200, 201 and 10,000 characters and null; `dismiss_unanswered_older` with -1, 0, 1, 90 and 91; the list-full tile's count (rows not yet old) at 4,999 and 5,000, and 0 when all 5,000 rows are old; `admin_unanswered_questions()` deleting a row first asked 90 days ago and keeping one first asked 89 days ago; a direct `select` on `unanswered_questions` by an admin failing with permission denied (`throws_ok` 42501: the table has no grant to `authenticated`); `show_products` kept after an edit; a text first asked 91 days ago and last asked yesterday, asked again, deleted and kept fresh with `times` 1; `answer_unanswered` with 120 and 121 characters, a dismissed key and a non-admin; `save_website_answer` with a `from_text_key` whose row has gone (saved, `done`); a duplicate button key; the phone texts "+234 803 123 4567", "(0803) 123-4567" and "0803.123.4567" not kept and "I need 3 cartons and 4 packs" kept; the concurrent cases in `tests/auth/answers_concurrency.test.ts` with separate connections (two saves of the same suggested order, the same question, and a double-submitted create, each ending as `order_taken`, `duplicate` or `done`, and with 5 Distributors answers on, two different ones switched on at once ending as one `done` and one `too_many_distributors`; never a raw error); the same new unanswered text sent twice at once counting 2, and with 4,999 kept, two different new texts at once ending at exactly 5,000. e2e at desktop and 375px: add, edit, switch off, suggested limit, order taken, stale, every DESIGN §F4.2 message, history, dismiss, dismiss all and by age, Write an answer; creates `tests/shared/fixtures/text_rules.json` and the `test:auth` check that the SQL functions agree with it; `admin_unanswered_questions()` with 1,500 kept rows returning `count` 1500 and 500 rows; `answer_unanswered` on a gone key returning `gone`; `authenticated` refused on `record_unanswered`; update and delete on `website_answer_events` refused (as an admin, and as `postgres` without the removal setting); a `topic` outside the six refused; three buttons and an unknown button key refused; an other way of 1 character refused; a direct `select` on the three tables refused or empty for a signed-out visitor, a distributor and an admin without the second factor; `costs 2 days` and `price 99` allowed, `price 100` refused; a save with nothing changed (`done`, no event, version kept) and an update of an unknown id (`stale`); the Website answers list with two tokened answers (one off but suggested, one on and not suggested): Topic, each Show value (Suggested lists only answers that are on), search by a token in the question and in the answer, the Suggested column, and the 375px card; an `answer` of `   ` refused (`empty`), 600 characters plus a trailing space allowed, and a `\r\n` pair counted as one character; in `answers_cache.test.ts`, an anon GET of `rpc/record_unanswered?q=abc` refused with no row written; `no_long_numbers` refusing `0123456789`, `0803 123 4567`, `(0803) 123 4567` and `(012) 345 6789` in an answer and allowing `7 days` and `minimum 100 cartons`; a switched-off answer holding a number another on answer holds edited and saved `done`, then switched on `order_taken`, and a switched-off answer given a number while six others are on saved `done`; at 4,999 kept rows, the same new text sent twice at once ending at 5,000 rows with `times` 2; `no_long_numbers` refusing `06/12/2026` and allowing `order 10, 20 or 30 cartons`; a refused Write an answer (a price typed) keeping its unanswered row; `npm run db:types` run so the generated database types and the admin's typed RPC wrappers cover the new functions; `too_many_distributors` for a 7th Distributors answer that is on, with the same answer allowed when switched off or on another topic |
| 3 | Ask Charis and the For distributors Questions | Text rules: one fixture, `tests/shared/fixtures/text_rules.json` (added in PR 2 with the SQL functions), lists strings with the expected `answer_key`, empty-phrase (every small word in §F6.1 alone and in a pair, such as "Charis Foods" and "the of", is `empty_phrase`, and each beside one real word is not, so the SQL and website lists can't drift), phone-or-email and `private.norm` results (including "x ?", "x??" and "x?."); a `test:auth` test feeds each string to the SQL functions on the local stack through `tests/auth/local.ts`'s `sql()` helper, and Vitest checks the website's copies against the same file, so the two can't drift. Seeded phrases: a `test:auth` test reads the 12 answers from the local stack's `website_answers()` and runs every seeded main question and other way through the matcher, with a search function that always returns `none`, so the test always uses what the migration loaded and every main question must reach its own answer through step 1 (exact; "How do I get paid for a supermarket I introduce?" is reached only this way, as its words tie with "If I introduce a supermarket…"), and every other way through steps 3 and 4. Vitest, in `tests/shared/ask_charis_matching.test.ts` (run by `test:shared` in CI), against a pure matcher module that takes the answers and a search function as inputs (no `import.meta.env`), using a fixture of the 12 starting answers that a `test:auth` test compares field by field with the local stack's `website_answers()`, so a seed change that the fixture misses fails CI, which joins the coverage list (PR 3 adds the matcher and text-rules modules to `vitest.config.ts`'s coverage include, at 100%), and which asserts the number of searches for every row as well as the result: the §F6.2 table; plurals, ties and their order, the price words, empty phrases, and scores at exactly 0.6, 0.4 and a gap of exactly 0.15 (scores compare as whole-number fractions, cross-multiplied, so no rounding error); a place with more than 6 candidates making exactly 6 searches; the search stub asserting that no two calls are in flight at once, and that a first candidate which answers stops the later ones being called; "how much does it cost to ship a carton to Kano" and "how much is it to get it delivered to Lagos" not price. e2e on `/distributors` and on another page: the price question and "where can I buy in Kano", checking each Become a distributor address; on a phone, See all shops closing the box on Where To Buy. e2e at desktop and 375px with route-stubbed results for each `search_outlets` kind, `fallback`, `total` 0 and an error: open and close, keyboard, every state in DESIGN §F3.4, a staff change appearing, a price question, pills showing their answer by id and a pill whose answer was switched off, one test on the local stack with no stubbing that first makes its own uniquely named town with 4 published shops, some with phone and email in the database (`tests/e2e/framework/outlets.ts`, as `where.spec.ts` does), asks "where can I buy in {that town}" and "where can I buy in Kano" (a state in `locations`), and checks the count, 3 rows, no phone, WhatsApp, email or website, and the See all shops address; a staff change showing on an open page once its copy is over 5 minutes old (clock moved forward, with the `no-cache` fetch); no cookie set, and every request the box makes going to the Supabase host and the §F4 and §F6 functions only (checked on About Us, which makes no data calls of its own: `fetch` and `xhr` requests recorded after the page has loaded, while the box answers a price, a shops and a no-match question); no answers request before the box is first opened; `role="log"` with `aria-live="polite"`; a 300-character question cut to 200 (the `record_unanswered` request value checked at exactly 200 for no-match texts of 200 and 201 characters; for a 200-character text naming a long place, every `search_outlets` value is at most 60 characters, no call is refused and the shops state still shows, and a 61-character place is sent cut to exactly 60); every button key's address (§F6.4), an unmatched question recorded once and its failure ignored, the 11th in an hour not sent and the 11th sent once the first send is over 60 minutes old, blocked `sessionStorage`, one test on the local stack with no stubbing that a no-match question writes its row, can't-load, Try again and a late reply, one fetch per page load shared with the page, a refresh on Send and on a pill press after the clock moves past 5 minutes, with the first question after that answered from the new copy, a hung search showing "Couldn't look up shops right now." after 8 seconds, with "Looking for shops…" shown meanwhile and nothing recorded, Try again after a hung load starting a new request, the conversation kept after moving to `/about` and after a reload, focus back on the Ask Charis button after X, the number of `search_outlets` requests (2 for "where can I buy in Port Harcourt please", 0 for a question with no place), the See all shops address for "Port Harcourt please" and "Port Harcourt, Rivers" (`q=Port Harcourt`), the Ask Charis button never covering a page's main button at 375px (the buttons marked `data-bottom-cta` in DESIGN §F3.1), sweeping the scroll in steps of 20px or less past each of them and, after each step, waiting two animation frames for the lift to settle before checking, plus one jump straight to each, a failed refresh keeping the old copy, a question sent while loading answered once the answers arrive and not recorded, the For distributors page's answer buttons (Become a distributor to the register page, no self-link), the Questions section's order, cap and absence, the text field in view at 375 by 400; at 375px the box is full screen with no side scroll and every box button at least 44px tall (`boundingBox().height`); "what products do you sell" showing five links to `/product/syrup`, `grain`, `meal`, `oats` and `date` and no price; one e2e that a Did you mean question writes its row and a price question and a shops question write none; at 375px with the box open, Tab pressed past the last control and Shift+Tab from the first keeping `document.activeElement` inside the dialog, and at 1280px the page behind still reachable; a shop search that errors or times out showing "Couldn't look up shops right now." with See all shops and recording nothing |

**Test data:** PR 2 adds `tests/e2e/framework/answers.ts`, which deletes a test's own answers, their events and unanswered rows by its unique token (with `set local charis.personal_data_removal = 'on'` as `postgres`, the bypass `private.keep_fixed` honours, as `outlets.ts` does), so an interrupted local run can be cleaned up. CI runs each Playwright project against its own local stack with one worker, so projects can't disturb each other. Within a project, a test that adds, edits, switches off or reorders answers makes and changes its own answers, with a question containing a unique token, and puts things back; tests find rows and pills by their own unique text, never by position or count; tests that read the 12 starting answers or the Distributors Questions only read, or stub `rpc/website_answers`; the tests that must move the six shared suggested orders, and Dismiss all, run in both admin projects (each has its own stack in CI) and put the seed back in `finally`. Locally, run these specs with `--workers=1` and one project at a time (`npm run test:e2e` runs both admin projects together, so run `--project=admin-desktop` and then `--project=admin-phone`; `tests/README.md`'s Phase 4 table says so). In `test:auth`, the concurrency tests switch a seed answer off and back on in `finally`, and the seeded-phrase test first checks the 12 seed ids with their `active` and `suggested_order`, so it fails clearly if a test left the seed changed.

Each PR is reviewed by the five-reviewer review and merged when it agrees 5/5 and CI is green (owner, 6 December 2026).

### F9. Release

- **Way back:** the migration only adds, so it is never rolled back; a bad website or admin release is rolled back by Worker (§11), a wrong answer is fixed in the admin, and abuse is stopped by revoking `anon` execute (§F4).
- **Order:** the migration reaches production (`db push`, §11.1) before the website and the admin that call it. The portal's new Distributors and Supermarkets links point at the website, so they work once the website's domain moves (launch step 9), like the portal's other website links.
- **Privacy notice (launch gate, not yet done):** Charis's adviser confirms the line under the Ask Charis box (PRD FR-43), which is the notice website visitors see, and this record of what Ask Charis keeps, for the adviser: "When Ask Charis can't answer a question clearly (no answer, or only suggestions), we keep only the words typed (we try never to keep a phone number or email address, and nothing else about the visitor; the hosting platforms, Supabase and Cloudflare, keep their ordinary request logs, which can include the words of a shop search and the visitor's IP address, for their usual period, which the adviser checks at launch step 9) so staff can add answers. Only Charis staff see them, and they are deleted about 90 days after first being asked (at the next question Ask Charis can't answer clearly, or when staff open the list, so a little later in a quiet spell), and from Charis's database backups when those expire." It is not added to `docs/TERMS.md`, which is the distributor terms and privacy notice shown in the portal word for word (`tests/e2e/portal/account/terms.spec.ts`).
- **Earnings terms (launch gate, before any distributor is invited):** Charis's adviser adds the supermarket earnings rules to the distributor terms (`docs/TERMS.md` and the portal's copy in `packages/shared`, together): earnings are on new orders after a branch is linked, become due when the supermarket has paid in full, and unpaid earnings are lost if the branch is unlinked or the account closed (PRD §S6.6). The team's choice (owner: "answer all your own questions"); the website says only the short version.
- **Collection before launch:** there is no standing hosted stack (the hosted proof in §13 is throwaway); `record_unanswered` is open to `anon` in production from the launch release (step 3), but the box is public only from launch step 9 (before that it is on the `workers.dev` address, linked from nowhere), so the adviser's check at step 9 comes before any real visitor's text; accepted (the team's choice under the owner's "answer all your own questions").
- **Hand checks (launch gate):** before launch step 9 the lead developer records on the launch PR, with the date: the box opening in under one second on a slow-3G setting, the screen-reader pass, the AA contrast of the new styles (PRD §F10), Ask Charis used once on the `workers.dev` site with the browser's tools open, confirming no cookie is set and every request goes to the Supabase host, and Ask Charis on a real iPhone (Safari) and a real Android phone (tap the field, type, send: the field and Send stay above the keyboard).
- **Recording:** at launch step 9, on the `workers.dev` address, the owner or lead developer types one real question the starting answers cannot match into the box, sees it in Questions with no answer and dismisses it, and records the result on the launch PR (real use, not test data; if the row does not appear within a minute, step 9 stops before the domain is attached: check the grants and `check:auth`, and fix forward); this proves the browser write through the hosted gateway, which no other check covers.
- **Timing:** after launch step 3 and before the owner signs off the Website answers, the owner makes one small real edit in production during the read-through and the lead developer times how long the `workers.dev` website takes to show it; if it is over 10 minutes, check the response headers: if a shared cache is serving the call, shorten `max-age`; otherwise shorten the website's 5-minute refresh. If the website is early, the box shows "isn't available" (AC-43.4) and the For distributors page leaves out its Questions, so nothing breaks.
- **Lead time** stays at least 7 days (owner, 6 December 2026, "Keep 7 days"); nothing to change in Settings.
- **Order of suggested answers:** all six orders are used by the starting answers, so moving one means unticking it first; the Order field's help says so.
- **Starting answers:** before the website goes live, the owner reads the 12 answers in the admin's Website answers and edits any wording, and supplies (or confirms launching without) three answers only Charis can write: how long approval takes, a billing answer (owing, charges, refunds) and a returns answer; staff add them in the admin, the approval answer with topic Distributors and the billing and returns answers with topic Buying and delivery. Because the 6 seeded Distributors answers fill the For distributors page, staff first move "How do I get paid for a supermarket I introduce?" to topic Supermarkets (the page keeps its own Earn by introducing supermarkets section and "If I introduce a supermarket, do I make money?"). The read-through also looks at three questions recorded as known limits (§F6.2) and adds answers or other ways where it helps: "How much do I pay to register?", "how do I place an order" and "what do you make" (owner, 6 December 2026, "Seed the 12 answers now").
- `website_answers()` and the Cache-Control header are checked once more in production with `curl -i` at launch step 9, as Phase 2's were at its release, and the uptime keyword check on it is added (§11).
- **Restore:** after a database restore, admins re-check Website answers (edits since the backup are lost) and accept that unanswered questions since the backup are gone (§8).

---

## Part R: Business records

Covers the staff admin's Business records section (expenses, salaries, loans, machinery, owner money, other income, monthly reports). Built as Phase 5. Its sections are numbered §R1, §R2 and so on; a § number with no letter is a core section of this document.

**Status:** Draft v28, 6 December 2026. Database built (PR #54); the screens and `get-record-file` built in the screens PR (v28: the screens PR applies the rest of §R12: §2, §3 and §4.2, `CLAUDE.md` `/records/*`, DESIGN §4 and §9; v27: review round 3 of build PR #54: text limits listed, report refusals returned as values, a mid-month date is not a month, search text is plain, voided Phase 1 and Phase 3 money does not start the Months list, a staff rename in the payee's history; v26: review round 2 of build PR #54: month arguments of the functions are first days as YYYY-MM-DD, only the list filters take YYYY-MM; an id and a typed name together are refused; edits send the current payee or lender; record rows are never deleted; what lands with the screens PR; v25: review round 1 of build PR #54: dates from 2000 on, month arguments as YYYY-MM, refusal details for files, salary lines and staff dates, kept payouts listed with their reason, duplicate matches name who recorded them, files saved with a record are in its history, a rename keeps On or Off, no changed-since panel when nothing changed, staff history in the pay list; v24: review round 23 of PR #52: a record's own name is never a duplicate, no future salary month, a voided loan opens no repayment, the stale author field, rounding, the duplicate check on record only; v23: review round 22 of PR #52: file removal written once by its own trigger, a second removal refused, expense lists include salaries, staff as payees on other entries, loan fees; v22: review round 21 of PR #52: the loan write sentence, the salary link filter, keys are uuids, loan file history, future-month lock code; v21: review round 20 of PR #52: a staff payee never a lender by id or typed name, figure lists without voided rows, salary file locks; v20: review round 19 of PR #52: loan fields refused on other kinds, any payee but staff as a lender; v19: review round 18 of PR #52: CLAUDE.md and the §R2 diagram name `get-record-file`, repayment field checks, the paid-month lock race; v18: review round 17 of PR #52: an unanswered request is sent again only on a press, typos; v17: review round 16 of PR #52: a stored key never used by a new form, missing files marked by the server, the interest part required, the Months CSV, every CSV checked against its screen, delivery charge and loose settlements in the fixtures; v16: review round 15 of PR #52: the Counted total on Entries, the Months CSV kept after each lock, key scope per record, stale authors for every record, payee name clashes; v15: review round 14 of PR #52: settings tests, release check without a production distributor, no reason on a file add, the stale author source; v14: review round 13 of PR #52: list totals from the server, re-lock after a restore, the release way back step, repayments on a switched-off lender, the salary-month filter, file changes and the version; v13: review round 12 of PR #52: voided records read-only in every write, the way back reverts the screens only, the file-read functions and grant, the staff-row lock, the confirm flags and key refusal, name normalising; v12: review round 11 of PR #52: reads only through named functions, the detail and history functions, voided rows count 0, a lender change refused while repayments stand, payees fixed on repayments and salaries, file actions in the history, lock-race outcomes, the Months differences, keys cleared on sign-out; v11: review round 10 of PR #52: history for payees made while recording and for receipt changes, payee totals in and out, payees on loan and salary entries, the salary-batch repeat, the launch timing; v10: review round 9 of PR #52: the changed-since panel on reopened months, loan edits moving their cash entry, switched-off payees by id, interest-only repayments, staff dates in order, the settings figures; v9: review round 8 of PR #52: one reply envelope, `admin_br_entries` told its figure, new payees and lenders on edit, partial-write tests, a transaction id on `br_requests`, the owner's instruction as the yes for the main-doc lines, cost and first-use watch; v8: review round 7 of PR #52: refusals returned as values, the sales and payout list screens, staff payees read-only outside Salaries, the year figures defined, `record_id` for batches, append-only and duplicate tests; v7: review round 6 of PR #52: a named write-once trigger for `br_requests`, keys scoped to the admin and function, the duplicate rule in one wording, CSV of every matching row, the counted column of each list, per-case concurrency outcomes, storage tests, removal of `name_key`, small rules; v6: review round 5 of PR #52: a stored refusal is returned as itself and the next try uses a new key with files uploaded again, `br_requests` result written once, the date re-check for every record, the duplicate match rule, the payee kind change, tests; v5: review round 4 of PR #52: one request-key rule for every write and where it is checked, typed payees, owner money with no category, a possible-duplicate warning, more tests, the first-release way back, removal gates; v4: review round 3 of PR #52 under the owner's "just build and merge" of 6 December 2026: salaries counted by the date paid, voided loans owe nothing, request keys on every write as §4.4, voided records read-only, files on loans, the full personal-data list, restore with locked months, the Phase 5 confirmations; v3: review round 2 of PR #52 and the owner's answer of 6 December 2026 that a salary needs both its months open: signed "got this money" payouts, repayments refused on voided loans, loan_received entries edited only through the loan, the pay-list months, a repayment's loan fixed, the admins lock first, personal-data removal, restore order, the share of expenses, more tests, new payees under the request key, loans not dated after today, the CSV sign; v2: the five-reviewer review of PR #52 and the owner's answers of 6 December 2026: payouts voided as "got this money", lock order, every record under the month lock, one request table for repeats, system categories, drill-down functions, the receipt flow, change history, release order, tests, §R4 to §R13).

§R12 lists what this part added to the core sections and to `CLAUDE.md`; they were applied when it was built, with the owner's yes.

Phase 5 adds a private ledger to the staff admin. Admins record every naira that leaves the business and every naira that comes in other than sales. Sales and distributor payouts are read from the Phase 1 and Phase 3 tables, never typed again. The database works out every report figure.

---

### R1. How the parts connect

```mermaid
flowchart LR
  ADMIN(["Charis admin"]) --> ACCESS["Cloudflare Access"] --> ADM["Staff admin · Business records<br/>/records · /entries · /salaries · /loans<br/>/reports · /months · /settings"]
  subgraph SB["Supabase (same project)"]
    FN["br_* functions<br/>security definer · is_admin() · expected_version<br/>month advisory locks"]
    T[("br_requests · br_entries · br_entry_versions<br/>br_category_groups · br_categories · br_payees · br_staff<br/>br_loans · br_months · br_month_events · br_files<br/>br_change_history")]
    P1[("Phase 1: payment_credits · refunds")]
    P3[("Phase 3: sm_payments · sm_refunds<br/>distributor_payouts · sm_adjustment_settlements")]
    V["admin_br_* report and list functions"]
    EF["get-record-file"]
    ST[("Storage: private 'records' bucket")]
  end
  ADM -- "supabase-js, admin session (aal2)" --> FN
  ADM --> V
  V --> T
  V --> P1
  V --> P3
  ADM -- "upload (insert only)" --> ST
  ADM -- "open a receipt" --> EF --> ST
```

### R2. What changes where

| Place | Change |
|---|---|
| `supabase/migrations/` | One migration for the tables, RLS, functions and seeds (no views: reads go through the `admin_br_*` functions) in §R4 to §R8, plus the bucket and its policies. Additive only: no existing table, function or policy changes. |
| `apps/admin/src/records/` | The new section (§R9). The admin bar gains **Business records**. |
| `supabase/functions/get-record-file/` | Opens a receipt or loan file for an admin (§R8.2). |
| `packages/shared/` | Nothing new. Money and date helpers are reused. |
| `scripts/test-world.ts` | A Phase 5 set of records in every state, with `expected` figures (§R10). |
| `scripts/check-auth` recorded values | The `records` bucket, its policies and grants, and the anon refusals in §R12. |
| `apps/portal`, `apps/website` | Nothing. No Phase 5 code reaches them, and a build check proves it (§R10). |

### R3. Principles carried over

- **Records only.** No money moves through the site (owner, 5 and 6 December 2026). An entry is written after the money moved.
- **Every write is an RPC.** Tables have no insert, update or delete grant for `authenticated`. Every function checks `is_admin()` (which includes `session_is_live()` and aal2), locks what it needs in the order in §R6.0, takes `expected_version` for changes, writes history in the same transaction, and works out totals itself (§7).
- **Nothing is deleted.** Entries and loans are voided with a reason; categories and payees are switched off; staff get a left month. History tables are append-only (`private.keep_fixed`).
- **Money in kobo,** `bigint`, above zero; direction is fixed by the kind, never a negative amount.
- **Dates are Nigerian dates** (`date`, `Africa/Lagos`, from `private.clock_now()`); a month is `date_trunc('month', d)::date`.
- **Keep it simple** (owner, 5 December 2026): no approvals, no schedules, no background jobs, no emails.

### R4. Data

All tables are in `public`, RLS on, with no direct select, insert, update or delete grant to `authenticated` or `anon`: admins read only through the `admin_br_*` functions in §R8.1 (each checks `is_admin()`), and write only through the `br_*` functions. Rules that read another table (a category's group or `is_other`) are enforced by the `br_*` functions, not by check constraints.

| Table | Columns |
|---|---|
| `br_requests` | one row per write request, for repeats: `key` (uuid made by the browser, primary key; the `records` path check in `get-record-file` accepts only uuid segments, as `get-receipt` does), `created_by`, `function`, `request_hash` (of every argument, lines and flags included), `result jsonb` (the outcome, a refusal included), `record_id`, `txid` (`txid_current()` at insert), `at`. Used by every `br_*` write function (§R6.0). A repeat with the same key and hash returns `result`. With a different hash: if the stored result is a success (`result->>'result' = 'done'`), it returns `{ "result": "already_recorded", "record_id" }`, which the screen treats as saved and opens; if the stored result is a refusal, it returns that refusal unchanged. After any refusal the screen starts a new key (and uploads its kept files again under it, §R8.2), so a confirmation (`confirm_duplicate`, `confirm_second`) or a retry after a reopen is a new request. A repeat is matched on `key`, `created_by` and `function`; the same key from another admin or for another function is refused with `{ "result": "key_in_use" }`. Its trigger is `private.br_requests_write_once` (not `keep_fixed`, which would let listed columns change again): it refuses any delete and any update except setting `result` and `record_id` from null while `txid` equals the current transaction, and lets the §R8.4 owner step through exactly as `keep_fixed` does. |
| `br_category_groups` | `id`, `name` (unique), `kind` (`expense` / `machinery` / `income`), `sort`. Seeded with the seven groups in PRD §R5.2. Changed only by migration. |
| `br_categories` | `id`, `group_id`, `name` (unique within the group, by normalised key), `system` (`other` / `salaries` / null), `active`, `version`. Seeded with PRD §R5.2: each group's Other has `system = 'other'`, People › Salaries and wages has `system = 'salaries'`. A system category can be renamed, never switched off. A category with entries is never deleted. |
| `br_payees` | `id`, `name`, `name_key` (the name trimmed, lower-cased and with runs of spaces made one; punctuation kept; unique), `kind` (`supplier` / `staff` / `lender` / `other`), `note`, `active`, `version`. |
| `br_staff` | the pay list (PRD §R5.3): `id`, `payee_id` (unique, a `staff` payee), `role_title`, `usual_pay_kobo` (above zero), `started_on`, `left_on` (first of the month they left, or null), `version`. On the salary sheet for a month while `started_on` is on or before that month's last day and (`left_on` is null or `left_on` is on or after the salary month), so the month someone starts and the month they leave are both included. |
| `br_loans` | `id`, `lender_payee_id`, `received_on`, `amount_kobo` (above zero), `method`, `terms_note`, `version`, `created_by`, `created_at`, `voided_at`, `voided_by`, `void_reason`. |
| `br_entries` | one row per money movement: `id`, `request_key` (the `br_requests` key that made it), `kind` (below), `direction` (`out` / `in`, fixed by `kind`), `paid_on`, `amount_kobo` (above zero), `category_id`, `payee_id` (nullable), `method` (`transfer` / `cash` / `cheque` / `pos`), `reference`, `note`, `salary_month` and `staff_id` (salary only), `loan_id` (`loan_received` and `loan_repayment`), `interest_kobo` (`loan_repayment`: required, 0 to `amount_kobo`; blank is refused as `invalid`), `version`, `created_by`, `created_at`, `voided_at`, `voided_by`, `void_reason`. |
| `br_entry_versions` | append-only: `entry_id`, `version`, the full row as `jsonb`, `action` (`recorded` / `edited` / `voided`), `reason` (required from version 2), `by`, `at`. Written by every create, edit and void. |
| `br_files` | `id`, `entry_id` or `loan_id` (exactly one), `storage_path` (unique), `mime_type` and `size_bytes` (as Storage recorded them at upload, never typed by the browser), `added_by`, `added_at`, `removed_at`, `removed_by`, `remove_reason`. At most 3 not-removed files per entry or loan. `private.br_files_write_once`: an update may only set `removed_at`, `removed_by` and `remove_reason` from null (once, by `br_remove_file`); every other update and any delete is refused, except the §R8.4 owner step. (Not `keep_fixed`, which would let listed columns change again.) |
| `br_months` | `month` (first day, primary key), `locked` (boolean), `version`. A month with no row is open, version 0; lock and reopen insert the row if missing. |
| `br_month_events` | append-only: `month`, `action` (`locked` / `reopened`), `reason` (required for `reopened`), `data jsonb` (required for `locked`: the month's distributor sales, supermarket sales and payouts at that moment), `by`, `at`. |
| `br_change_history` | append-only: `table_name`, `row_id`, `action` (`created` / `edited` / `voided` / `switched_off` / `switched_on` / `file_added` / `file_removed`), `before jsonb`, `after jsonb`, `reason` (required for loan edits and voids, staff pay changes and file removals), `by`, `at`. Written by `br_record_loan`, `br_edit_loan`, `br_void_loan`, every `br_save_*`, a payee or lender created inside `br_record_entry`, `br_edit_entry`, `br_record_loan` or `br_edit_loan` (action `created`), and `br_add_files` and `br_remove_file` (table `br_files`, actions `file_added` with no reason and `file_removed` with the reason); files saved with the record by `br_record_entry` or `br_record_loan` get their `file_added` row too, so the history lists every receipt (review round 1 of PR #54). A rename sent with no `active` keeps the item On or Off. |

**Entry kinds** (`kind`, with its direction and category):

| Kind | Direction | Category | Made by |
|---|---|---|---|
| `expense` | out | an active category in an `expense` or `machinery` group, not Salaries and wages | `br_record_entry` |
| `salary` | out | always Salaries and wages; `payee_id` is the staff member's payee | `br_record_salaries` only |
| `loan_repayment` | out | none; `payee_id` is the loan's lender | `br_record_entry` |
| `owner_out` | out | none | `br_record_entry` |
| `other_income` | in | an active category in the `income` group | `br_record_entry` |
| `loan_received` | in | none; `payee_id` is the loan's lender (a lender change in `br_edit_loan` updates it) | `br_record_loan` only |
| `owner_in` | in | none | `br_record_entry` |

An entry in a category with `system = 'other'` needs a note.

### R5. Money rules

All figures are worked out by the database, by Lagos month of the date named. A salary counts in the month it was paid (`paid_on`), not the month it is for, as every other figure is cash basis (owner, 6 December 2026, Q2; builder choice from review round 3); the lock still needs both months open (§R6.1).

| Figure | Rule |
|---|---|
| `br_sales_distributor(month)` | Σ Phase 1 `payment_credits.amount_kobo` not voided, by `credit_date` − Σ Phase 1 `refunds.amount_kobo` by `refund_date` (Phase 1 refunds are never voided) |
| `br_sales_supermarket(month)` | Σ `sm_payments.amount_kobo` not voided, by `received_on` − Σ `sm_refunds.amount_kobo` not voided, by `refunded_on` |
| `br_payouts(month)` | Σ `distributor_payouts.total_kobo` not voided, by `paid_on` + Σ over `sm_adjustment_settlements` not undone whose `payout_id` is a voided payout of (+`amount_kobo` for kind `share`, −`amount_kobo` for kind `adjustment`), by that payout's `paid_on` (a payout voided as "got this money", owner, 6 December 2026). Phase 3 stores both kinds as positive amounts (`private.sm_add_settlement`), so the sign comes from the kind, as in Phase 3's own settled figures; with nothing undone this equals the payout's `total_kobo`, and an undone settlement takes only its own line out. A correction voids the old payout with no settlements and records a new one, so each payout counts once. Settlements with no `payout_id` are not counted (PRD §R6.3) |
| `br_other_income(month)` | Σ `other_income` entries not voided |
| `br_expenses(month)` | Σ `expense` + `salary` entries not voided, by group and category (machinery included in full, owner, 6 December 2026) |
| `br_interest(month)` | Σ `interest_kobo` of `loan_repayment` entries not voided |
| **Profit** | sales (both) + other income − expenses − payouts − interest |
| **Cash in** | sales (both) + other income + `loan_received` + `owner_in` |
| **Cash out** | expenses + payouts + `loan_repayment` (whole amount) + `owner_out` |
| **Net cash** | cash in − cash out |
| `br_loan_owed(loan)` | 0 for a voided loan (left out of the total owed; it keeps its Voided status); otherwise `amount_kobo` − Σ (repayment `amount_kobo` − `interest_kobo`) over repayments not voided. Never stored; §R6.2 and §R6.4 keep it at 0 or above, and a pgTAP test proves no path makes it negative. **Paid off** at 0 |

- The Phase 3 delivery charge (`sm_orders.delivery_charge_kobo`) is **not** read (owner, 6 December 2026).
- **Locked months and later corrections (owner, 6 December 2026):** a Phase 1 or Phase 3 payment, refund, payout or settlement corrected later moves the figure for its month, even a locked one, because those records belong to their own screens and are never blocked by a Phase 5 lock. `admin_br_month` compares the current sales and payouts with the `data` of the last `locked` event and returns the differences whenever the month has a `locked` event, open (reopened) or locked; locking again stores fresh `data`, which clears them. They are shown as "Sales changed since this month was locked" or "Payouts changed since this month was locked" with the amount.

### R6. Rules the functions enforce

#### R6.0 Locks and order

Every write function takes `request_key` as its first argument, and runs in this order: take the caller's admins lock (step 0); insert the key into `br_requests` (`on conflict do nothing`, so two calls with the same key are serialised and the second waits); if the key already has a result, return it as §R4 says and stop; otherwise take the locks below, then check (month lock, version, status, rules), then write, and store the outcome (success or refusal) in `br_requests.result` in the same transaction. Every reply uses one envelope: a success is `{ "result": "done", "record_id", … }` (a salary batch adds `entry_ids`), and every refusal is `{ "result": "<code>", … }` with a code other than `done` (`month_locked` with `month`, `stale` with `by`, `at`, `version` (`by` and `at` from the newest of the record's last `br_entry_versions` row and its `file_added` or `file_removed` history rows for entries; the newest `br_change_history` row for loans (including its `file_added` and `file_removed` rows, found by `br_files.loan_id`, which `admin_br_history` and `admin_br_loan` also show), categories, payees and staff; the newest `br_month_events` row for months), `possible_duplicate` with `matches`, `already_paid` with `people`, `invalid` with `fields`, and so on), never raised, so the request row and its stored refusal commit; a raise is only for an unexpected error, which rolls back and stores nothing. (The Phase 1 helper `private.refuse`, which raises, is not used by `br_*` functions.) For a salary batch `record_id` is null and `result` lists the `entry_ids`, so a repeat with a different hash returns `{ "result": "already_recorded", "entry_ids" }` and the screen shows "Saved: N salaries, total ₦X" with a link to Entries filtered by kind salary and that salary month (`admin_br_entries` takes `salary_month` as a filter); for a loan it is the loan id; `br_entries.request_key` is not unique. So a retry after a lost reply returns the first outcome even if the month was locked or the record changed meanwhile. (§1.1 lists idempotency keys on every action as left out of release 1; Phase 5 is the stated exception, §R12.)
**Refusal details (build, review round 1 of PR #54).** Some refusals carry what the screen needs to put the message beside the right field: a file refusal adds `file` with `problem` (`not_a_list`, `too_many` with `room`, `repeated`, `wrong_place`, `already_used`, `not_uploaded`, `type_or_size`, or `none_given`) and the `path` it is about; a salary batch with bad lines adds `lines`, the `staff_id` of each bad line; a staff date change that would leave a salary outside the dates adds `name` and `month` (the earliest such salary month, YYYY-MM). `possible_duplicate` matches carry `by` (who recorded the match) and `at`. **Dates:** every date (`paid_on`, `received_on`, `started_on`) must be a full YYYY-MM-DD from 1 January 2000 on (the same floor as `admin_br_year`), so a mistyped year can never stretch the Months list; the functions' month arguments (`month`, `salary_month`, `left_on`) are Postgres `date`s, so the screen sends the first day of the month as YYYY-MM-DD (a value that is not a date is turned away by PostgREST before the function runs, so the screen builds it from the route's YYYY-MM); only the `month` and `salary_month` filters of `admin_br_entries`, which arrive as JSON, also take YYYY-MM. **Payee or lender, never both:** a call that sends both an id (`payee_id`, `lender_payee_id`) and a typed new name is refused as `invalid` with `fields: ["payee"]` (`["lender"]` for loans), so a typed name is never silently dropped. On an edit the screen always sends the record's current payee or lender id unless the admin picked or typed another: an expense or other income edit with neither clears the payee, and a loan edit with neither is refused as `invalid` `lender`. **Renames:** a payee or staff rename takes a lock on the new name (advisory class 5007), so two admins renaming to the same name at once get `duplicate`, never a raised error. **Text limits:** a field over its limit is refused as `invalid` naming it: `reference` 60 characters; `note`, `reason` and a salary line's note 500 (a long line note refuses the batch as `lines` with that `staff_id`); `terms_note` 1000; a payee, lender or staff name 120; a category name and `role_title` 80. The screens set the same `maxlength` and show DESIGN §R3's "Keep it to {N} characters." **Reads refuse as values too:** a report or list function given no month, a year outside 2000 to 2100, a `kind` other than distributor or supermarket, or a `from` after `to` returns `{ "result": "invalid", "fields": ["month"] }` (`year`, `kind`, `from_day`, `to_day`), never a raised error, so the screen shows DESIGN's words; a `month` or `salary_month` filter that is not the first of a month is refused the same way. The Entries search matches the typed text as plain text (`%` and `_` are not wildcards). A staff rename also writes an `edited` row to that person's payee history. **Never deleted:** `br_categories`, `br_payees`, `br_staff`, `br_loans`, `br_entries` and `br_months` refuse every delete (`never_deleted` trigger, `fixed_record`), except in the §R8.4 owner step, as Phase 1 money tables do.
0. The caller's `admins` row `for share` (`private.require_admin()`, §7.2), so a removed admin's call is refused.
1. `pg_advisory_xact_lock` on each month it reads as locked or writes into, for both the old and the new date (and, for a salary, its `salary_month`), lowest month first (key: a fixed Phase 5 namespace + the month as `yyyymm`). Lock and reopen take the same lock, so a month cannot be locked while a record dated in it is being written.
2. The loan row `for update`, then its `voided_at` checked, before any repayment is recorded, edited or voided, or the loan edited or voided. A repayment's loan never changes (§R6.2), so only one loan is ever locked.
3. The `br_staff` rows `for update`, in id order, before the already-paid check.
4. The entry or loan row `for update`, then its `version` is compared. Every function that learned a record's old date or month from the record before this lock (edit and void of entries and loans, `br_add_files`, `br_remove_file`) re-reads the date here and refuses as stale if its month is not one it locked.

#### R6.1 The month lock

Every function that writes or changes a dated record (an entry, a salary, a loan or its `loan_received` entry, a repayment) or adds or removes a file refuses when any affected month, old or new, is locked: `{ "result": "month_locked", "month": "2026-11" }`, naming the lowest locked month when more than one is. A repayment's affected months are its own `paid_on` months only, not its loan's `received_on` month. A salary needs both its salary month and the month it was paid open (owner, 6 December 2026); both are locked in step 1, lowest first. A salary batch with any line refused this way is refused whole. Category, payee and staff changes are not dated and are not refused; they never change a past amount, and their history is in `br_change_history`.

#### R6.2 Entries
- `br_record_entry(request_key, kind, paid_on, amount_kobo, category_id, payee_id or new_payee_name, method, reference, note, loan_id, interest_kobo, file_paths[], confirm_duplicate)` returns the entry. It refuses kinds `salary` and `loan_received`. A `new_payee_name` creates the payee in the same transaction, under the same request key, so a repeat after a lost reply returns the first result instead of refusing the name. Its kind is `supplier` for money out and `other` for money in (a new lender is `lender`); the admin can change it on the Payees tab. A name that matches an existing payee by `name_key` uses that payee if it is on (a staff payee may be the payee of an expense or other income, for example a staff member repaid for fuel; only salaries go on the salary sheet and its already-paid check), and is refused with "{name} is switched off" if it is off. Owner money in and out take no category and no payee. The screen suggests existing payees whose names start with or contain what is typed (builder choice, review round 4), so a near-same name is picked rather than typed again.
- `br_edit_entry(request_key, entry_id, expected_version, fields…, reason)`: the `kind` never changes (void and record again instead). Every other field can change (date, amount, category, payee, method, reference, note; for a repayment the interest part; for a salary the amount, date, method and note). A salary edit cannot change `staff_id`, `salary_month` or the payee; a repayment edit cannot change `loan_id` or the payee (void and record again); their payee always comes from the staff member or the loan. Refused when voided. Keeping a category that has since been switched off is allowed; only changing to a switched-off category is refused. A repayment's `paid_on` cannot be before its loan's `received_on`, and a loan's `received_on` cannot move after its first repayment not voided. `br_edit_entry` also accepts `new_payee_name` in place of `payee_id`, with the same rules as recording. A `loan_received` entry is never edited, voided or given files here: it changes only through its loan (§R6.4), and its entry page links there.
- `br_void_entry(request_key, entry_id, expected_version, reason)`. A `loan_received` entry is voided only by voiding its loan. A void cannot be undone (owner, 6 December 2026).
- Refused when: the amount is missing, zero or below zero; a required field (date, method, and the category for an expense or other income) is missing; `paid_on` is after today in Lagos; the category is switched off (new entries and category changes only); the category does not fit the kind (§R4); a `system = 'other'` category has no note; a repayment's `interest_kobo` is more than its amount; a repayment, or an edit of one, would take the loan below ₦0 owed; the repayment's loan is voided; the payee or lender picked by id is switched off (new records and payee changes only, as for categories; a repayment's lender comes from its loan and is never refused for being switched off); the reason is empty (edit, void). An interest-only repayment (interest equal to the amount) is allowed on a loan that owes ₦0.00, so a last interest charge after the principal is repaid still counts as loan interest.
- **Repeats.** Every write (create, edit, void, add or remove a file, lock, reopen, save a category, payee or staff member) takes a `request_key` recorded in `br_requests`; a repeat with the same key and hash returns the first result, so a double press never shows "Changed by…". The screen keeps each key and its exact request in `localStorage` per admin, form and record (the entry, loan, month, category, payee or staff id) before the first call, reuses them on a retry and after a reload, and removes them only after a definite success, a refusal that created nothing, or sign-out, as §4.4. A stored key is never used for a different request: when a form opens and finds a stored request with no answer, it shows that request's values with "We didn't hear back about this one. Send it again to check." and sends it again, as it is, only when the admin presses **Send it again** (a page load never sends anything, §4.4); only after its answer does the form clear and take a new key. A new or changed request always gets a new key; buttons are disabled while sending.
- **Possible duplicate (builder choice, review round 4):** The possible-duplicate check runs only on `br_record_entry`, never on an edit. `br_record_entry` warns when an entry not voided matches: kind, date and amount are equal and either both payees are set and equal, or at least one side has no payee and both references are set and equal; otherwise no warning. The check is advisory and takes no lock (two tabs at the same moment can both pass). It refuses returning `{ "result": "possible_duplicate", "matches" }`; the screen lists them and the admin records it anyway only with `confirm_duplicate` ("This is a different payment").
- **Voided records are read-only:** `br_edit_entry`, `br_void_entry`, `br_edit_loan`, `br_void_loan`, `br_add_files` and `br_remove_file` refuse a voided entry or loan (`{ "result": "voided" }`).
- A stale `expected_version` returns `{ "result": "stale", "by", "at", "version" }`; the screen shows "Changed by {name} at {time}. Reload to see it." with the typed values kept.

#### R6.3 Salaries
- `admin_br_salary_sheet(salary_month)` returns each staff member on the pay list for that month with `usual_pay_kobo` and any salary entries not voided already recorded for that month (amount, date).
- `br_record_salaries(request_key, salary_month, paid_on, method, lines[{staff_id, amount_kobo, note, confirm_second}])` (the `confirm_second` flag is per line) writes one `salary` entry per line in one transaction, with the §R6.1 and §R6.2 rules.
- A line for a person who already has a salary not voided for that month is refused unless its `confirm_second` is true; the refusal lists those people, with amount and date, so the screen can ask "Record another?". Two lines for the same person in one batch are refused. A line for someone not on that month's sheet (§R4) is refused (`not_on_sheet`). `salary_month` must be the first day of a month and not after the current month (Lagos clock); a later month is refused as `{ "result": "invalid", "fields": ["salary_month"] }` (builder choice). A batch with no lines is refused.

#### R6.4 Loans
- `br_record_loan(request_key, lender_payee_id or new_lender_name, received_on, amount_kobo, method, terms_note, file_paths[])`; in it and in `br_edit_loan`, a lender that resolves (by id or by `name_key`) to a staff payee is refused as `{ "result": "invalid", "fields": ["lender"] }`. `br_record_loan` writes the loan, its `loan_received` entry and a `br_change_history` row together. `received_on` cannot be after today in Lagos, and its month must be open.
- `br_edit_loan(request_key, loan_id, expected_version, fields…, reason)` changes lender (by id or `new_lender_name`; refused while the loan has a repayment not voided, "This loan has repayments, so its lender can't change. Void its repayments first."), date, amount, method or terms; the amount cannot drop below the principal already repaid; `received_on` cannot be after today; both the old and the new month must be open. The `loan_received` entry follows in the same transaction (its own version and `br_entry_versions` row).
- `br_void_loan(request_key, loan_id, expected_version, reason)` is refused while a repayment not voided exists; it voids the `loan_received` entry too.

#### R6.5 Months
- `br_lock_month(request_key, month, expected_version)` and `br_reopen_month(request_key, month, expected_version, reason)`. Only a past or the current month can be locked (a future month is refused as `{ "result": "invalid", "fields": ["month"] }`); locking a locked month and reopening an open month are refused as stale. Reopen needs a reason. Lock stores the month's distributor sales, supermarket sales and payouts in the event's `data`.

#### R6.6 Categories, payees and staff
- `br_save_category`, `br_save_payee`, `br_save_staff`, each with `request_key` and `expected_version`; each locks its row `for update` before its version and rule checks (`br_save_staff` before the salary-range check). Names are checked for duplicates by their normalised key. A system category cannot be switched off. A staff pay change needs a reason; adding, renaming and switching off need none (builder choice, review round 4: PRD §R9's "why" is recorded where a reason is asked). Each writes `br_change_history` with before and after. Staff come off the pay list by their left month, never by switching off; staff payees are managed only on Salaries. `br_save_payee` also changes a payee's kind (supplier, lender or other), with history, and refuses a `staff` payee (staff are renamed and ended only on Salaries, through `br_save_staff`). Adding a staff member whose name is already a payee of any other kind is refused; a typed new payee name is inserted `on conflict (name_key) do nothing` and then selected, so two record or edit calls typing the same new name share one payee. `br_save_staff` refuses any existing `name_key` other than this person's own payee, a staff payee included, with "{name} is already a payee. Rename that payee first, or pick a different name." (builder choice). A staff member's `started_on` or `left_on` cannot change so that a month holding one of their salaries not voided falls outside the range, and `left_on` cannot be before `started_on`.

### R7. Access

| Object | Admin (aal2, live session) | Distributor | anon |
|---|---|---|---|
| Every `br_*` table and `admin_br_*` function | read through the `admin_br_*` functions | none | none |
| `records` bucket | insert own uploads under `{own user id}/{request key}/{file uuid}`; no read, update or delete | none | none |
| `get-record-file` | yes | refused | refused |

- **Decision (owner, 6 December 2026):** every admin can record and read business records ("for now our admin is still our staff. we can change later"). A later staff role would not get them.
- No Phase 5 column sits on any row a distributor can read, and no Phase 5 view joins a distributor-readable view (§5.3).

### R8. Functions and files

#### R8.1 Reports and lists
| Function | Returns |
|---|---|
| `admin_br_month(month)` | every figure in §R5 for that month, by group and category, plus the lock status, every reopen, and the "changed since locked" differences |
| `admin_br_year(year)` | the 12 months with income, spending (expenses + payouts + loan interest), profit (income − spending), status, and the running year-to-date profit (the columns PRD §R6.2 and DESIGN §R2.7 show) |
| `admin_br_by_category(from, to)` | each category's total and its share of total expenses (machinery included; payouts and loan interest are not categories), rounded to one decimal place in the database (Postgres `round(numeric, 1)`, half away from zero; shares are not forced to add to 100), highest first; both dates included; `from` after `to` refused; an empty range returns no rows |
| `admin_br_loans()` | each loan with received, principal repaid, interest paid, still owed, paid off |
| `admin_br_machinery(year)` | every machinery entry not voided in that year, with the total |
| `admin_br_entries(filters, figure)` | (a `month` filter that is not a month, or a figure with no month, returns `{ "result": "invalid", "fields": ["month"] }`; an unknown figure returns `fields: ["figure"]`; with no month filter the Entries screen lists every month) the entries behind any entry figure (search text over note, payee and reference; kind; category; group; payee; loan; month; salary month; method; voided or not), newest first, 25 a page; a voided row shows with `counted_kobo` 0 and never adds to a total; a list opened from a report figure never includes voided rows; `figure` names the report figure it was opened from (`expense`, which lists expense and salary entries as `br_expenses` counts them, `other_income`, `interest`, `repayments`, `loan_received`, `owner_in`, `owner_out`, or none from the Entries screen) and sets `counted_kobo`: `interest_kobo` for `interest`, `amount_kobo` for every other |
| `admin_br_sales_lines(month, kind)` (screen `/records/sales`) | the Phase 1 credits and refunds (`kind = distributor`) or Phase 3 payments and refunds (`kind = supermarket`) behind the sales figures, with order or account, date and amount |
| `admin_br_payout_lines(month)` (screen `/records/payouts`) | the payouts and "got this money" settlements behind the payouts figure, plus `kept_payouts`: one header per payout voided as "got this money" with settlements still standing (`payout_id`, distributor, day, `total_kobo`, `void_reason`, `got_this_money`, `counted_kobo`), so its kept lines show under their payout and reason |
| `admin_br_settings()` | each category with its number of entries, and each payee with its kind, number of entries, and this year's money out to it and money in from it, shown separately (Categories and payees screen) |
| `admin_br_months()` | every month from the first month with any Phase 1, Phase 3 or Phase 5 money to the current month, its status, who locked it and when, every reopen with date, who and reason, and, for each month with a `locked` event whose figures have since moved, the sales and payouts differences against the last lock (the same shared function as `admin_br_month`; null when nothing changed, so the screen shows the panel only when it is not null); voided entries and voided Phase 1 credits, Phase 3 payments, refunds and payouts do not set the first month |
| `admin_br_entry(id)` | one entry with its versions, its files (each with `present`, read from `storage.objects` inside the function, so a missing one is marked before any click) and its history, and the newest version or file change's author and time for the stale message, as §R6.0 |
| `admin_br_loan(id)` | one loan with its repayments and the running still owed after each, its files (with `present`, as for entries) and its history |
| `admin_br_staff()` | every pay-list row (including people who left) with started, left, usual pay and `history` (the `admin_br_history('br_staff', id)` rows) |
| `admin_br_history(table, id)` | the `br_change_history` rows of one category, payee, staff member or loan, newest first |

Each figure and the list it opens are built from the same SQL (a shared private function per figure), so they cannot differ (PRD AC-56.2), and pgTAP proves it for every figure. Every list returns a `counted_kobo` column, the amount that row adds to the figure: the entry amount for expenses, income, loan received, repayments in the cash view and owner money, `interest_kobo` for the loan interest line, the signed settlement amount (share +, adjustment −) or `total_kobo` for the payouts line, and the credit or refund (refund −) for sales. The figure equals the sum of `counted_kobo`. Each list function also returns a `totals` object computed over every matching row in the same SQL (for `admin_br_entries`, `out_kobo` and `in_kobo` of rows not voided and `counted_kobo` (voided rows 0); for the sales and payout lists, `counted_kobo`), so the screen never sums only the loaded page; a list opened from the interest figure shows only rows with `counted_kobo` above 0. CSV is made in the browser and holds every row that matches the screen's current filters, fetching all pages first, not only the rows loaded (builder choice, review round 6). Lists with Download CSV: the monthly report, Entries (and every list opened from a report figure, which is Entries, sales lines or payout lines with a filter), the Months list (every month, status, who locked it and when, every reopen with date, who and reason, and any changed-since-lock amounts), the loans list, and the three Reports sections. Each CSV is built from the same function result as its screen. CSV rows: amounts as plain signed numbers in naira with two decimals (a loss or a fall is negative, for example `-2051500.00`), with a Profit or Loss word column beside a result, as on screen; the monthly CSV holds both the profit view and the cash view, each row labelled; dates as YYYY-MM-DD; text cells quoted, and a text cell starting with `=`, `+`, `-`, `@`, tab or carriage return prefixed by `'` so a spreadsheet never runs it as a formula. Amount cells are never prefixed. No new library.

#### R8.2 Files
- Upload follows the Phase 1 receipt flow (§4.5): 1 to 3 files, JPG, PNG or PDF, up to 10 MB each (the bucket enforces type and size), uploaded first to `{admin user id}/{request key}/{file uuid}` without upsert, then the paths are passed to `br_record_entry` or `br_record_loan` (or `br_add_files(request_key, entry_id or loan_id, expected_version, paths)` for a saved one). The function checks each path is under this admin's id and this request key, that the object exists, and reads its type and size from Storage.
- If an upload fails before saving, nothing is saved and the files already uploaded are kept for the retry, as in Phase 1. After a refusal (a possible duplicate, a locked month), the next try is a new request key, so the screen uploads the kept files again under the new key before sending; the old uploads stay unattached, as in Phase 1. If the record saved but `br_add_files` fails, the entry page shows "Receipt not saved. Add it again." with the add-file button.
- `get-record-file` calls `can_read_record_file(file_id)` as the user (is_admin, file not removed) and then `record_file(file_id)` with the server key to find the path, as `get-receipt` does with its pair; `record_file` is granted to `service_role` only. It checks on every request, streams it with `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`, as `get-receipt` does. A missing object returns 404 and the screen shows "File missing".
- `br_remove_file(request_key, file_id, expected_version of its entry or loan, reason)` refuses a file already removed (`{ "result": "stale" }`) and otherwise marks it removed (a file change, added or removed, raises `version` and writes a `file_added` or `file_removed` history row, not a `br_entry_versions` row); the object stays in the bucket (until a personal-data removal, §R8.4). Removed files leave the receipt list and are named in the history only, never opened. A file whose object is missing can be removed the same way, which frees its place in the 3-file limit.

#### R8.3 Backup and recovery (owner, 6 December 2026)
- Supabase backups do not include stored files. The owner accepted on 6 December 2026 that business-records receipts are not backed up, as for Phase 1 receipts, to be revisited if the accountant needs them as evidence.
- **If data is restored from a backup:** in this order, before any new record: (1) the Phase 1 and Phase 3 re-entry and bank check in §8 are finished; (2) an admin writes down, from the Months CSV the admin saves after each lock and reopen (DESIGN §R2.8), which is kept outside the system, every month that was locked at the time of loss, then reopens, with the reason "Restored from backup", every month that came back locked and has records to re-enter; a "changed since locked" panel on a month locked in the backup is expected until step 4; (3) the admin re-enters every Phase 5 record made since the backup from the bank statements and paper receipts; with no saved CSV, the admin locks again every past month that has records, after step 3; (4) only then is every month that was locked at the time of loss locked again (including months locked after the backup was taken, which came back open), so each lock stores the right sales and payout figures; (5) the lead developer runs `check:auth`. A `br_files` row whose object is missing shows "File missing" and can be removed with a reason.

#### R8.4 Removing personal data

§7 "Removing personal data" gains Phase 5. When a person asks (a former staff member, a payee), the lead developer first applies §7's checks (the period the law or Charis requires has passed) and does not remove a lender's details while a loan from them is not paid off; then, recording each step as in §7: keeps as business records the amounts, dates, kinds, categories and months; replaces, for that person's rows only: `br_payees.name`, `name_key` and `note`; `br_staff.role_title`; `br_loans.terms_note` and `void_reason`; the `note`, `reference` and `void_reason` of their entries; `br_files.remove_reason`; every `reason` in `br_entry_versions`, `br_change_history` and `br_month_events` that names them; and the same fields inside the `br_entry_versions.row`, `br_change_history.before`/`after` and `br_requests.result` copies; and deletes their receipt and agreement files through the Storage API (SQL leaves them behind). Each replaced name and name_key becomes "Removed {payee id}", so the unique `name_key` never collides. Uploads never attached to a record (a save that failed) stay under `{admin id}/{request key}/`, as Phase 1 receipts do; at a removal they are listed and checked by hand. The `keep_fixed` triggers on `br_entry_versions`, `br_change_history` and `br_month_events`, and on `br_requests` apart from its write-once `result` and `record_id` (§R4), allow only this owner step, as for the Phase 1 snapshots.

### R9. Admin routes

| Route | Screen (DESIGN §R2) |
|---|---|
| `/records` | Monthly report, opening on the last full month |
| `/records/entries` | Entry list with filters; **+ Record** |
| `/records/entries/new?kind=…&loan=<loan id>` | Record an entry (the loan is chosen when opened from a loan; a voided loan's id opens the form with no loan chosen) |
| `/records/entries/:id` | Entry with its files and history; Edit, Void |
| `/records/entries/:id/edit` | Edit an entry (kind fixed, reason) |
| `/records/salaries` | Record salaries; staff pay list and staff form |
| `/records/loans`, `/records/loans/new`, `/records/loans/:id` | Loans; record a loan; one loan with edit, void and repayments |
| `/records/reports` | Year at a glance, spending by category, machinery |
| `/records/months` | Lock, reopen and every event |
| `/records/sales?kind=distributor|supermarket&month=YYYY-MM` | Sales behind a report figure (DESIGN §R2.11) |
| `/records/payouts?month=YYYY-MM` | Payouts behind a report figure (DESIGN §R2.11) |
| `/records/settings` | Categories and payees |

All routes are lazy, as the other sections (`Later`).

### R10. Tests

A table in `tests/README.md` maps every Phase 5 acceptance criterion (AC-50.1 to AC-56.3, with AC-50.3) to the test that proves it, as §12 requires.

- **pgTAP:**
  - access for every table and function × signed out, distributor (each status), admin, admin without aal2, including direct update and delete refused on `br_categories`, `br_payees` and `br_staff`;
  - every §R6 refusal, one per function, including the month lock for `br_record_entry`, `br_edit_entry`, `br_void_entry`, `br_record_salaries`, `br_record_loan`, `br_edit_loan`, `br_void_loan`, `br_add_files` and `br_remove_file`, on the old and the new date;
  - repeats: same key and hash returns the first result (entry, salary batch, loan, files, and a new payee or lender typed with them); same key with different lines or flags after a success returns `already_recorded` with the record id, after a refusal returns that refusal; `possible_duplicate` then `confirm_duplicate` on a new key records one entry, and on the same key returns the stored refusal (the same for `confirm_second`); `br_requests.result` cannot be changed once set;
  - salaries: already paid refused without `confirm_second`, allowed with it; a voided salary not counted; two lines for one person refused; a batch with one line in a locked month refused whole; the salary month locked with the paid month open, and the reverse, each refused; someone in the month they started and the month they left accepted, the month before they started and the month after they left refused; a `salary_month` that is not the first of a month refused; an empty batch refused;
  - categories: a system category cannot be switched off; `expense` cannot use Salaries and wages; Other needs a note;
  - a pay change saved with the person's name unchanged is accepted, and a payee renamed to its own name in other letter case is accepted; a salary month after the current month refused;
  - settings (AC-50.3): `br_save_category` refuses a name already in the group by normalised key and allows it in another group; `br_save_payee` refuses a duplicate `name_key` (other than the record's own) ("Ade Ltd" and " ade  ltd"); a system category can be renamed; rename, switch off, switch on and a payee kind change each write a `br_change_history` row with before and after; a stale `expected_version` returns `stale`;
  - every §R5 figure on fixed data that also includes a supermarket order with a delivery charge and a settlement with no `payout_id` (both leave every figure and every `counted_kobo` sum unchanged), and that includes a voided entry, a corrected Phase 1 credit, a Phase 1 refund, a voided `sm_payment`, a voided `sm_refund`, a corrected payout, a payout voided as "did not get this money", one voided as "got this money" with a share line and a negative adjustment line (the figure equals its `total_kobo`), then one of its settlements undone (only that line leaves the figure), a loan with two repayments, a machinery entry and owner money;
  - every figure equals the sum of `counted_kobo` over the rows its list function returns (interest and payouts included);
  - a repayment dated before its loan was received refused; a loan's date moved after its first repayment refused; keeping a switched-off category on an amount edit accepted, changing to one refused; a staff date change that would drop a month holding their salary refused; a staff name already used by a supplier refused; a key reused by another admin or for another function refused;
  - boundaries: `paid_on` today and tomorrow in Lagos (clock set to 23:59 and 00:00 Lagos); records on the first and last day of a month; a repayment equal to owed and 1 kobo over; `interest_kobo` equal to the amount and 1 kobo over; a loan edited to exactly the principal repaid and 1 kobo below;
  - lock, reopen, lock again, and "changed since locked" compared with the last lock event after: a Phase 1 credit corrected, a Phase 1 refund, a voided `sm_payment`, a payout voided, and a "got this money" settlement undone, each moving only its own line;
  - lock a future month refused; lock a locked month and reopen an open month refused as stale;
  - salaries already recorded: `br_edit_entry`, `br_void_entry`, `br_add_files` and `br_remove_file` on a salary refused with `month_locked` naming the salary month when only the salary month is locked, and naming the paid month when only that is locked; an edit moving `paid_on` into a locked month refused;
  - voided records: `br_edit_entry`, `br_void_entry`, `br_edit_loan`, `br_void_loan`, `br_add_files` and `br_remove_file` on a voided entry and on a voided loan refused; a loan whose only repayment is voided can be voided and can change lender; a voided loan shows ₦0.00 owed and is left out of the total;
  - a salary counts in its paid month's expenses, not its salary month's;
  - repeats on every write: a second call with the same key returns the first result (every create, edit, void, lock, reopen, file add and remove, and each `br_save_*`); the same key with a different hash returns `already_recorded` with the record id; a retry after the month was locked, or after the record changed, returns the first outcome, not `month_locked` or `stale`;
  - validation: for every writing function (entry, loan, salary line, staff pay), an amount of 0, −1 and missing refused and 1 kobo accepted; a missing date, method or required category refused; owner money with a category or payee refused; a repayment with a category id or a payee id refused (its payee always comes from the loan); `loan_id` or `interest_kobo` on any kind other than a repayment (and `loan_id` on a loan received, which the loan sets) refused as `invalid`; a staff payee as a lender refused, whether picked by id or typed as a name matching its `name_key`, with `{ "result": "invalid", "fields": ["lender"] }`;
  - possible duplicate: a second entry with the same kind, date, amount and payee refused without `confirm_duplicate` and accepted with it; a voided match not counted;
  - typed payees: a new payee gets supplier or other by direction, a new lender gets lender; a switched-off match refused;
  - reports: an empty date range returns an empty list; records on `from` and on `to` both included; `from` after `to` refused; records on 31 December and 1 January land in their own years; running totals match a hand-made list; each share is its category total over total expenses, rounded to one decimal place, with the rounding written in §R8.1; no expenses gives no shares and no error;
  - lock clock: at 23:59 Lagos on 30 November, November can be locked and December cannot; at 00:00 Lagos on 1 December, December can be locked and January cannot;
  - loans: a repayment on a voided loan refused; a repayment edit changing `loan_id` refused; `br_edit_entry`, `br_void_entry`, `br_add_files` and `br_remove_file` on a `loan_received` entry refused; `received_on` today accepted and tomorrow refused (record and edit);
  - `br_change_history` rows for loan, staff, payee and category changes;
  - append-only: UPDATE and DELETE on `br_entry_versions`, `br_change_history` and `br_month_events` refused (as the table owner and as an admin); `br_requests` refuses delete and any update except the first set of `result` and `record_id`; the §R8.4 owner step is the only way through;
  - versions: record, edit and void of one entry leave versions 1 to 3 with the right action, the full row, and a reason from version 2;
  - every §R6 refusal comes back as a value in the one envelope and is stored, so the same key returns it again; a success is `result = 'done'`;
  - nothing partial: a two-line salary batch whose second line is refused (already paid, or not on the sheet) leaves no salary entry; a refused `br_record_entry` or `br_record_loan` with a new payee or lender name leaves no new payee; each leaves only its `br_requests` row;
  - a repayment dated in an open month on a loan received in a locked month is accepted; one dated in the locked month is refused;
  - a salary line for someone not on that month's sheet refused with `{ "result": "not_on_sheet", "people" }`;
  - after `br_edit_loan` changes the amount or date, the `loan_received` entry has the new amount and `paid_on` and a new `br_entry_versions` row, and `admin_br_month` cash-in moves from the old month to the new; after `br_void_loan` the entry is voided and cash-in drops by the loan amount;
  - "changed since locked": a month locked, then reopened, then a Phase 1 credit corrected, still shows the difference; locking it again clears it;
  - each month of `admin_br_year` equals `admin_br_month` for that month, and `admin_br_by_category` totals equal the month category figures;
  - an edit that lowers a repayment's interest part so the loan would owe below ₦0.00 refused; an interest-only repayment on a paid-off loan accepted; a switched-off payee picked by id refused; `left_on` before `started_on` refused;
  - every cash-view figure (loan received, repayments, owner money in and out) equals the sum of `counted_kobo` from `admin_br_entries` opened with that figure;
  - possible duplicate, every branch: payees both set and equal warns; payees both set and different with equal references does not; one side without a payee and references both set and equal warns; one side without a payee and a reference missing does not; a different kind, date or amount does not; a voided match does not;
  - a payee created inside a record or edit call has a `created` history row; adding a file writes a `file_added` row (no reason) and removing one writes a `file_removed` row with the reason; `br_files` refuses any change but the one-time removal (setting a removed file's removal columns again is refused, even as the table owner); `br_remove_file` on a file already removed returns `stale`; salary, repayment and loan-received entries carry the right `payee_id`; a salary batch repeated with a different hash returns its `entry_ids`; when both salary months are locked the lower is named;
  - each list's `totals.counted_kobo` equals its figure and the sum of `counted_kobo` over every page, including the interest figure; `out_kobo` and `in_kobo` equal the Entries totals;
  - `admin_br_months()` returns the same differences as `admin_br_month` for each month; a lender change on a loan with repayments refused; a payee change on a repayment or salary refused; voided rows count 0 in every total; there is no direct select on any `br_*` table for `authenticated`;
  - `admin_br_months()` starts at the first month with any money; `br_save_payee` on a staff payee refused.
- **Concurrency** (Node, two connections, as §12), each with its own expected outcome:
  - one success and one refusal, never both: two repayments on one loan sized so only one fits; a loan voided while a repayment on it saves; a loan edited down to the principal repaid while a repayment (with principal above ₦0) saves; two salary saves for one person and month; `br_save_staff` narrowing a person's dates racing a salary save for the month being dropped; a lock racing a reopen of the same month; two edits of one entry (the second is stale);
  - a lock racing a write into that month (a new entry, an edit moving an entry into it, `br_add_files`, a void, a salary with that salary month or that paid month): either the write commits and then the lock commits, or the lock commits and the write returns `month_locked`; each order is forced with a held transaction, and no write row ever commits after the lock;
  - both succeed, without a deadlock, within a timeout: two edits moving different entries in opposite directions between two months;
  - either order is accepted, but no write commits after the admin's removal committed: `remove_admin` while that admin's `br_*` write runs;
  - both calls return the same single record: the same request key sent twice at once.
- **Storage** (Node): uploading to the `records` bucket signed out, as a distributor, as an admin without aal2, and as an admin into another admin's folder is refused; an admin's upload into their own `{user id}/{request key}/` folder works; read, update, delete and overwrite are refused for every role, admins included.
- **Edge Function** (Node): `get-record-file` signed out, as a distributor, as an admin without aal2, for a removed file, for a missing object, and with config missing; headers checked.
- **Files:** 3 files accepted and a 4th refused; 10 MB accepted and 10 MB + 1 byte refused; a wrong type refused; a path under another admin or another request key refused.
- **Vitest:** the CSV builder (quoting, commas, newlines, a text cell starting with `=`, `+`, `-`, `@`, tab or carriage return, a negative amount left as a number, a loss row with its word); the form checks; any new date helper under three time zones.
- **Playwright (headless, desktop and 375px):** the PRD §R10 journey; a back-dated salary batch saved, repeated, and its Entries link showing the batch; Save disabled while a refused file row shows; every CSV (the monthly report in both views with a loss month, Year at a glance, Spending by category, Machinery, sales lines, payout lines, Entries, Loans and Months) compared row by row with its screen; a form reopened after a lost reply shows the unanswered request, sends nothing until Send is pressed, then resends it, and a new entry after it gets a new key; a missing file shows "File missing" with Remove when the page opens; an admin sees all seven section links (a select on a phone); on `/records/settings`, add, rename, switch off and on a category and a payee and change a payee's kind, with the duplicate message beside the field, "Always on" on system categories, staff payees read-only with "Managed on Salaries", and History listing the changes; the edit screen (every field, kind fixed, reason needed); an edit from a second tab after the first saved shows "Changed by…" with the typed values kept; a double click on Save entry, Save loan and Save salaries records once; salary ticks start empty and Save is disabled at 0; an already-paid person needs "Record another?"; the pay list add and edit, with a reason only for a pay change; lock, lock again and reopen need the second press, reopen needs a reason; a possible duplicate shows the match, needs the tick and records once; typing part of a payee name shows the suggestion; choosing a date in a locked month on a new entry, salary, loan or repayment shows the locked message and disables Save; a voided entry's Remove and picker are disabled; after an edit, the entry's history shows the old value, who, when and the reason; the monthly report opens on the last full month; each report figure opens its list, whose Counted total equals the figure; a paid-off loan is offered in the repayment picker and takes an interest-only repayment; Save stays disabled while a receipt is uploading; on a 375px phone the month select, search, filters, Show voided and Download CSV are all there; a save refused for a locked month (a new entry and a salary) shows the month by name ("November 2026") and a link to `/records/months`; a reply dropped, then a reload and Save again, records once; the loans list's CSV matches its table; a loan's files can be added and removed, and a missing one removed; on a loan received in a locked month, "+ Record a repayment" is enabled, a repayment dated in an open month saves, and one dated in the locked month shows the locked panel; a removed receipt leaves the list; a missing file can be removed; a locked entry's and a locked loan's message with Edit, Void and Remove disabled; a saved salary whose salary month is locked (paid month open) shows the panel naming the salary month; Months showing who locked each month and when, and two reopens, its Download CSV matching the list, and the "Download the Months CSV" message after a lock and a reopen; a distributor and a signed-out visitor refused on every `/records` route; no sideways scrolling at 375px on every screen; a CSV downloaded and compared row by row with the table, on a filtered Entries list of at least 26 matching rows over two pages (the CSV row count equals the list total and leaves out rows the filter hides), and the same for one report figure's list; the date field in a browser time zone other than Lagos. The real phone camera is checked by hand before release by the lead developer, on one iPhone and one Android phone, and the result is written in `tests/README.md`.
- **Build check:** the portal and website builds contain no `br_` or `/records` code.
- **Test world:** `npm run db:fresh` adds Phase 5 records across two months, one locked, with `expected` report figures checked by `check()`. It never runs against production.

### R11. Build and release order

1. Docs agreed (this PR).
2. Database: migration, pgTAP, concurrency tests, test world. Own branch, five-reviewer review, merge at 5/5 with CI green.
3. Admin screens and `get-record-file`, with Playwright. Own branch, review, merge.
4. **Release** (with the first release that includes Phase 5: if that is the launch itself, the checks below join launch steps 3 to 7 in §11.1; otherwise it is the next admin release after launch), following §11.1 "Releases after launch":
   - **Before:** §11.1 "Releases after launch" steps 1 to 3 apply (rehearsal on a local copy of the live migration set, the linked project printed and confirmed, a fresh backup).
   - **Order:** the migration (additive; the admin already live ignores the new tables), then `get-record-file`, then the admin build.
   - **Success signals:** `check:auth` (built as part of launch, §11.1; if it is not yet built when Phase 5 is released, the same checks are run by hand from its recorded values) passes with the new recorded values; the smoke check shows an admin sees `/records` and an empty report, and anon is refused on every `br_*` and `admin_br_*` object and on `get-record-file`; the distributor refusal is proved in the local rehearsal, pgTAP and Playwright and noted in the release note, because no distributor is created in production (§11.1 step 7); `/version.json` shows the new admin build.
   - **First real use:** after release, the lead developer records the first real entry with a receipt (a real expense, never a test entry, since records are never deleted), opens the receipt, edits the entry with a reason and checks its history.
   - **Way back:** §11.1 "Releases after launch" step 8 (roll the Worker back in Cloudflare, commit a revert on `main` of the admin screens PR only, and fast-forward `release`; the migration and the `check:auth` recorded values stay, because the tables, bucket and policies stay), and redeploy the previous `get-record-file` if it failed; on the first release there is no previous one, so delete the function (the rolled-back admin no longer calls it) and mark its `check:auth` line as expected missing until it is deployed again. The tables, functions and bucket stay, unused and private; no data is removed.

### R12. Additions to the main architecture and CLAUDE.md

**Split between the build PRs (review rounds 1 and 2 of PR #54):** the database PR (#54) applies §1.1, §5.3, §6.1, §7, §8, §11.1, §11.2, §12 and §14 lines and the `CLAUDE.md` docs and receipts lines. The screens PR applies the rest with the code they describe: §2 and §4.2 (the Business records routes and `get-record-file` in the diagram), §3 (`apps/admin/src/records/`, `supabase/functions/get-record-file/`), the `CLAUDE.md` admin routes `/records/*`, and DESIGN §4 and §9 lines. `npm run check:auth` does not exist yet, so its recorded values are added when it is built; until then §R11's checks are made by hand.

Applied in the build PR. The owner's instruction of 6 December 2026 ("once done start building this and review fix and merge you do not need my approval"; "dont ask questions just build and merge this to the end") is the yes for these lines:
- `docs/ARCHITECTURE.md`:
  - §2 and §4.2: the admin gains **Business records** (`/records/*`), and the §2 diagram's Edge Functions node gains `get-record-file`.
  - §3: `apps/admin/src/records/` and `supabase/functions/get-record-file/` in the layout.
  - §5.3: rows for the `br_*` tables and `admin_br_*` functions (admin only), and `record_file` added to the `service_role` grant list.
  - §6.1: a **Phase 5 (business records)** line listing the tables.
  - §7: the Phase 5 lock order (§R6.0 here), and "Removing personal data" gains the Phase 5 step in §R8.4 here.
  - §8: the private `records` bucket, `get-record-file`, the owner's acceptance that its files are not backed up, and the recovery order in §R8.3 here, with every month locked at the time of loss locked again (Phase 1 and 3 first, then Phase 5, then re-lock) added to "If data is ever damaged".
  - §11.1: `check:auth` recorded values (the `records` bucket private, its insert-only policy, no read grant; anon refused on every `br_*` and `admin_br_*` object; `get-record-file` refused without a session) and the smoke check lines in §R11 here; the "When something breaks" table gains "`get-record-file` failing: a receipt will not open: admins: redeploy the last good function".
  - §11.2: Phase 5 adds no service, vendor or job; its tables and the `records` bucket sit in the existing Supabase plan, watched with the rest.
  - §12: the Phase 5 tests in §R10 here.
  - §14: the decisions in §R13 below.
  - §1.1: the "Reports page" row notes that Phase 5 adds the business-records reports, and the "Idempotency keys on every action" row notes Phase 5 as the exception (every business-records write takes one, §R6.0).
- `docs/DESIGN.md`: §4 Confirmation gains the Phase 5 actions (void an entry or loan, remove a file, lock and reopen a month, record another salary) and §9 rows for them and for the other Phase 5 extensions (the row highlight in `--charis-cream`, the "Always on" label, the Counted column), under the owner's build mandate of 6 December 2026.
- `CLAUDE.md`: Read first gains Part R (Business records); the admin routes list gains `/records/*`; the receipts line in "Security and business rules" gains "Phase 5 business-records files go in the private `records` bucket and are opened only through `get-record-file`, which checks permission on every request."

### R13. Decisions

| Decision | Source |
|---|---|
| Phase 5 is business records: expenses, salaries, loans, machinery, delivery and logistics, other income, owner money; records and reports only | Owner, 6 December 2026 |
| Every admin can record and read them | Owner, 6 December 2026 |
| Sales count when the money arrives | Owner, 6 December 2026 |
| Machinery counted in full when paid | Owner, 6 December 2026 |
| Charis does not lend money | Owner, 6 December 2026 |
| The Phase 3 delivery charge is not counted | Owner, 6 December 2026 |
| Records from before launch allowed; no date after today | Owner, 6 December 2026 |
| Months are locked and can be reopened with a reason; the lock covers every dated record and file | Owner, 6 December 2026 |
| No bank or cash balances; bills recorded when paid | Owner, 6 December 2026 |
| "Other" with a note in every group | Owner, 6 December 2026 |
| Every rule first written as Proposed: edit with a reason (kind fixed), the starting categories, the salary flow, a loan is not income, the repayment limit, selling a machine as other income, owner money, no emails, POS as a method | Owner, 6 December 2026 (review of PR #52, D1) |
| A Phase 1 or Phase 3 correction still moves a locked month's sales or payouts, shown as "changed since locked" | Owner, 6 December 2026 (D2) |
| No undo of a void; record it again | Owner, 6 December 2026 (D3) |
| Business-records receipts are not in the backup, for now, with the recovery step | Owner, 6 December 2026 (D4) |
| A payout voided as "got this money" counts as money out while its settlement stands, signed by kind | Owner, 6 December 2026 (D5) |
| A salary needs both the month it is for and the month it was paid open | Owner, 6 December 2026 (review round 2, D6) |
| Loan interest is a report line, not a category; Salaries and wages and every Other are system categories | Builder, from the review of PR #52 (round 1, S4) |
| A repayment's loan is fixed (void and record again); new payees and lenders are created inside the record call | Builder, from the review of PR #52 (round 2, S3, S21) |
| A staff payee may be the payee of an expense or other income (not a lender); only salary entries count for already paid | Builder, from the review of PR #52 (round 22), changeable by the owner |
| A loan where the lender kept a fee is recorded as the full amount borrowed, with the fee as an expense (Running the business › Bank charges) the same day | Builder, from the review of PR #52 (round 22), changeable by the owner |
| A lender can be any payee except a staff payee (a supplier can lend); a typed new lender is created with kind lender | Builder, from the review of PR #52 (round 19), changeable by the owner |
| Adding a file to a saved record needs no reason (removing one does) | Builder, from the review of PR #52 (round 14), changeable by the owner |
| The current month can be locked before it ends (PRD Q7 says "once it is checked"); a lock mid-month refuses that month's later records until reopened | Builder, from the review of PR #52 (round 11), changeable by the owner |
| Every write takes a request key, checked first; typed payees get a kind by direction and are suggested as you type; owner money has no category or payee; a possible duplicate entry needs "This is a different payment"; a reason is asked only where §R6 says | Builder, from the review of PR #52 (round 4), under the owner's "just build and merge" of 6 December 2026 |
| A salary counts in the month it was paid; its person and salary month are fixed (void and record again); voided loans owe nothing; voided records are read-only; every write takes a request key; the Phase 5 two-step confirmations | Builder, from the review of PR #52 (round 3), under the owner's "just build and merge" of 6 December 2026 |

---

## Part B: Blog

Covers the website's blog (`/blog`, posts, author pages, share tags, sitemap and RSS) and the staff admin's Blog section. Built as Phase 6. Its sections are numbered §B1, §B2 and so on; a § number with no letter is a core section of this document.

**Status:** Draft v3, 6 December 2026 (v3: review round 2 of PR #66: the Website Worker CI job on the local-stack action and in `all`, the author's slug fixed on every publish and author change, exact keyset cursors, repeats and gone in the criteria, create with a deleted draft's id, test clean-up by author or creator, the no-profile Author list, the admin copy fallback. v2: review round 1 of PR #66: CI and test wiring, the Worker typecheck split, release order before launch, the order of answers and same-person repeats, keyset paging, author slugs and accents, Delete draft on screen, the pre-share check, topic values, WhatsApp links refused). Written from the Phase 6 investigation and the first five-reviewer review (B1, B2, S1 to S16, D1 to D7, notes), with the owner's answers of 6 December 2026 and the builder's choices in §B12.

The lines this part added to the core sections, to `docs/DESIGN.md` and to `CLAUDE.md` point here (§B13).

---

### B1. How the parts connect

- **Website pages** `/blog`, `/blog/:slug` and `/blog/author/:slug` are ordinary routes in `apps/website`, written in React like the other pages and built from the website's own components (DESIGN §B2). The home shows all topics and ignores `?topic=`; each card keeps its topic tag. They read four public database functions with the publishable key and no sign-in, as Where To Buy and Ask Charis do.
- **The Worker** (owner, D2): the website's Cloudflare Worker `charis-website` gains a small script that runs first for `/blog`, `/blog/*` and `/sitemap.xml`. For a post or author page it asks the database for that one row and writes the page's title and share tags into the built `index.html`; it also writes the sitemap and the RSS feed. Every other address is served from the built files exactly as today (§B7).
- **Staff** write in a new admin section, **Blog** (`/blog/*` in `apps/admin`), through staff-only database functions, and upload pictures straight to a public bucket, `blog-images`, which only admins can add to (§B8).
- **The marks reader** lives in `packages/blog/marks.ts` (§B6). Both apps use it and test their entry points against one fixture. The website imports nothing from `packages/shared`.
- No AI service, no new runtime library, no background job, no email. The new pieces are four tables, one bucket, eleven functions, two views, the Worker script and its tests.

```mermaid
flowchart LR
  V(["Visitor or a share preview"]) --> WK["charis-website Worker<br/>/blog, /blog/*, /sitemap.xml"]
  WK -- "blog_post(slug), blog_author(slug), blog_post_slugs() (anon, GET)" --> DB[("Supabase")]
  WK -- "everything else, and the page itself" --> AS["Built files (apps/website/dist)"]
  AS --> APP["apps/website: /blog pages"]
  APP -- "blog_posts, blog_post, blog_author (anon, GET)" --> DB
  APP -- "pictures (public URL)" --> ST[("Storage: blog-images")]
  S(["Staff"]) --> ACC["Cloudflare Access"] --> ADM["apps/admin: Blog"]
  ADM -- "save_blog_post, publish, take down, delete draft, save_blog_author (admin, aal2)" --> DB
  ADM -- "upload (insert only, admins)" --> ST
```

### B2. What changes where

| Place | Change | PR |
|---|---|---|
| `supabase/migrations/2026121X000100_blog.sql` (next free date and number at build time) | the tables, history, rules, RLS, grants, functions, views and the `blog-images` bucket and its policies (§B3 to §B5, §B8) | 1 |
| `packages/shared` database types | `npm run db:types` after the migration | 1 |
| `packages/blog/marks.ts` | Pure marks parser, text helpers and types used by the admin preview and public blog | Review fix |
| `tests/shared/fixtures/blog_marks.json` | the shared marks and address fixture (§B6.2), added with the SQL functions it checks | 1 |
| `apps/admin/src/blog/` | `Posts.tsx`, `PostEdit.tsx`, `History.tsx`, `Profile.tsx`, `marks.ts`, `pictures.ts`, `data.ts`, `blog.css`; routes `/blog`, `/blog/new`, `/blog/:id`, `/blog/:id/history`, `/blog/profile` in `routes.tsx`; `{ to: '/blog', label: 'Blog' }` after Website answers in `layout/Header.tsx` | 2 |
| `apps/website/src/components/Blog/` | `BlogHome.tsx`, `BlogPost.tsx`, `BlogAuthor.tsx`, `PostCard.tsx`, `Marks.tsx`, `marks.ts`, `api.ts`, `launch.ts` (`showFooterBlog = true` from 7 December 2026, item 78), `Blog.css`; routes in `App.tsx` | 3 |
| `apps/website/src/components/Footer/Footer.tsx` | Blog becomes `<Link to="/blog">`, shown only when `showFooterBlog` (a `blog` prop, as `signIn`); the `http://blog.charisfood.com` link is removed | 3 |
| `apps/portal/src/layout/Footer.tsx` | Blog after About Us, to `https://foodsfromcharis.com/blog` (localhost in dev, as its other website links), behind its own `showFooterBlog = false` and a `blog` prop | 3 |
| `apps/website/public/robots.txt` | adds `Sitemap: https://foodsfromcharis.com/sitemap.xml` | 3 |
| `tests/shared/footer_switch.test.ts`, `tests/e2e/website/pages.spec.ts` (line 649), `tests/e2e/portal/layout.spec.ts` (line 58) | the footer link lists without Blog while the switch is off, and with Blog to `/blog` and to the website's `/blog` when on (§B11) | 3 |
| `apps/website/worker/` | `index.ts` (the fetch handler), `decide.ts` (what to answer, with the fetch passed in), `meta.ts` (tags, sitemap and RSS text, and escaping), `tsconfig.json`, `worker-configuration.d.ts` (from `wrangler types`) | 4 |
| `apps/website/wrangler.jsonc` | `main`, the `ASSETS` binding, `run_worker_first`, `keep_vars` (§B7.4); this file is launch work in §11.4 step 1, and the Worker PR adds these lines to it (or creates it with them, if launch work has not yet) | 4 |
| `scripts/website-dev-vars.ts` | writes the git-ignored `apps/website/.dev.vars` from `.env.local` for `wrangler dev` | 4 |
| `tsconfig.json`, `package.json` `typecheck`, `eslint.config.ts` | the root tsconfig gains `"exclude": ["apps/website/worker"]`; `typecheck` becomes `tsc -p tsconfig.json && tsc -p apps/website/worker/tsconfig.json` (§B7.5); the Worker folder is under the website's lint rule and also may not import `apps/website/src`, `packages/shared`, the portal or the admin | 4 |
| `playwright.config.ts`, `.github/workflows/tests.yml`, `package.json` | **PR 2:** an `admin-safari` project, `{ name: 'admin-safari', testDir: 'tests/e2e/admin', testMatch: 'blog-upload.spec.ts', use: { ...desktop, browserName: 'webkit', baseURL: 'http://localhost:4174' } }`, a matrix entry `{ project: admin-safari, engine: webkit }` and `--project=admin-safari` in `test:e2e`. **PR 4:** a `website-worker` project with its own folder, `{ name: 'website-worker', testDir: 'tests/e2e/website-worker', use: { ...desktop, headless: true, baseURL: 'http://localhost:8787' } }` (its own folder, so `website-desktop` and `website-phone` never pick it up); a `test:website-worker` script (`npm run build -w apps/website && playwright test --project=website-worker --workers=1`); a CI job "Website Worker" that uses `./.github/actions/local-stack` with `browsers: chromium` (it runs `npm ci`, which installs the pinned `wrangler` and its `workerd`, then `ci-env.ts`, `db:start` and `ci-key.ts`, as the browser jobs), then builds the website and runs `npm run -s test:website-worker` with `PLAYWRIGHT_HEADLESS: '1'`, and is added to the `all` job's `needs` (which lists every job explicitly); `admin-safari` needs no new job, since it is one more entry in the existing `browser` matrix, which `all` already needs; and in the unit job a step `npm run -s types:worker && git diff --exit-code apps/website/worker/worker-configuration.d.ts` | 2, 4 |
| `package.json` dev dependencies | `wrangler`, pinned, if launch work has not already added it | 4 |
| `vitest.config.ts` | coverage `include` gains `apps/admin/src/blog/marks.ts` (PR 2), `apps/website/src/components/Blog/marks.ts` (PR 3), `apps/website/worker/meta.ts` and `apps/website/worker/decide.ts` (PR 4), and the common reader in `packages/blog/marks.ts`, all at the existing 100% thresholds | 2, 3, 4 |
| `tests/shared/no_long_dashes.test.ts` | also walks `apps/website/worker` | 4 |

The Ask Charis button (DESIGN §F3.1) is on every website page, so the blog's main buttons carry `data-bottom-cta` (DESIGN §B1) in PR 3.

### B3. Data

#### B3.1 `blog_authors`

| Column | Rule |
|---|---|
| `user_id` uuid, primary key | references `public.admins(user_id)`; one profile per admin; a removed admin keeps the row (owner, D5) |
| `name` | 2 to 60 characters, required |
| `slug` | unique; made by the database from `name` (§B4.3), following the name until the author's first post goes live, then fixed |
| `slug_fixed` | boolean, false until a post by this author goes live (any publish, or a live post's author changed to them), never false again |
| `role_title` | 0 to 60 characters (empty allowed) |
| `bio` | 0 to 300 characters |
| `photo_path` | null, or `authors/{user_id}/{uuid}.(jpg\|png)` in `blog-images` (§B8) |
| `version`, `created_at`, `updated_at` | as other staff-managed tables |

Separate from `admins`, so the sign-in tables are not touched.

#### B3.2 `blog_posts`

| Column | Rule |
|---|---|
| `id` uuid, primary key | chosen by the client on create, so a repeated create is the same post (Phase 4 pattern) |
| `slug` | unique; `^[a-z0-9]+(-[a-z0-9]+)*$`, 3 to 80 characters; made by the database from `title` on every save while the post has never been published, fixed from the first publish (§B4.3) |
| `title` | 3 to 90 characters, required on every save |
| `summary` | null or up to 200 characters in a draft; required to publish, with at least 10 (at publish and on every save of a published or taken down post) |
| `body` | 0 to 20,000 characters; at least 200 to publish; at most 10 pictures |
| `cover_path` | null or `posts/{uuid}.(jpg\|png)`; required to publish, and it and its card copy `posts/{uuid}-card.(jpg\|png)` must exist in the bucket (§B8) |
| `cover_alt` | null or up to 150 characters in a draft; required to publish, with at least 3 (at publish and on every save of a published or taken down post) |
| `author_id` | references `blog_authors(user_id)`; required to publish; on change it must be a profile of an active admin (§B5.2) |
| `topic` | null or one of `recipes`, `our-products`, `healthy-living`, `distributors-and-supermarkets`, `news`; required to publish. The same words are the `?topic=` values in website addresses, so nothing maps between them |
| `status` | `draft`, `published` or `unpublished` (§B3.3) |
| `ever_published` | boolean, false until the first publish, never false again |
| `published_at` | the first publish time (`private.clock_now()`), never changed after; readers' order and the date shown |
| `last_published_at` | the latest publish time, for the admin's "Live again since" line only |
| `unpublished_at`, `unpublished_by` | set by take down, cleared by publish again |
| `version`, `created_at`, `updated_at`, `created_by`, `updated_by` | as other staff-managed tables |

Indexes: `(status, published_at desc)`, `(status, topic, published_at desc)`, `(author_id, status, published_at desc)`.

"Characters" is the one length unit: every text is trimmed by the function before it is checked, `\r\n` is stored as `\n`, and a line break counts as one character.

#### B3.3 Status moves

| Status now | Save | Publish | Take down | Delete draft |
|---|---|---|---|---|
| `draft` (never published) | stays `draft`; draft rules (§B4.1) | to `published`; publish rules; sets `ever_published`, `published_at`; fixes `slug` | refused (`invalid_status`) | allowed: the row is deleted, a `deleted` event keeps every last value |
| `published` | stays `published`; publish rules; live within about 10 minutes | refused (`invalid_status`) | to `unpublished`; sets `unpublished_at`, `unpublished_by` | refused (`invalid_status`) |
| `unpublished` (Taken down) | stays `unpublished`; publish rules | to `published`; publish rules; `published_at` and `slug` unchanged | refused (`invalid_status`) | refused (`invalid_status`) |

A draft can only be a post that was never published (`status = 'draft'` implies `ever_published = false`, a check constraint), so "delete a never-published draft" is the whole rule. Every successful action writes exactly one event; a refused action, and a save that changes nothing (§B5.2), writes none. A taken down post stays "Taken down" until it is published again (PRD FR-67).

#### B3.4 History

- `blog_post_events`: `id`, `post_id` (no foreign key, so a deleted draft's history stays), `type` (`created`, `edited`, `published`, `unpublished`, `deleted`), `actor_id`, `at`, `changes` jsonb. For `created` and `edited`, `changes` holds `{field: {before, after}}` for each changed field among `title`, `summary`, `body`, `cover_path`, `cover_alt`, `topic`, `author_id`, `slug`, with full text (no restore button; staff copy back what they need). `deleted` holds every last value.
- `blog_author_events`: `id`, `user_id`, `type` (`created`, `edited`), `actor_id`, `at`, `changes` as above for `name`, `role_title`, `bio`, `photo_path`.
- Both are append-only: `private.keep_fixed('')` before update or delete, which allows only the personal-data removal setting (§7).

### B4. Rules

#### B4.1 Draft and publish rules

| Field | Every save (draft rules) | Publish, and every save of a `published` or `unpublished` post (publish rules) |
|---|---|---|
| title | 3 to 90; text rules | same |
| summary | empty, or up to 200; text rules | required, 10 to 200 |
| body | up to 20,000; text rules on its visible words; link and picture addresses (§B4.2); at most 10 pictures | at least 200 characters, and every picture exists in the bucket |
| cover_path | empty or the address shape (§B8) | required, and it and its card copy exist |
| cover_alt | empty, or up to 150; text rules | required, 3 to 150 |
| author_id | empty, or a profile (§B5.2) | required |
| topic | empty or one of the five | required |

The admin sends empty fields as null. Field problems come back together as `invalid_fields` with one detail per field (§B5.4), so the screen shows each beside its field.

#### B4.2 Text rules on visible words only (review B2)

Running the number check on the raw body refuses about one picture line in four, because a picture address's uuid digits join up once hyphens are removed (reproduced in the review). So the database checks only what readers see:

1. `private.blog_visible_text(body)` replaces every picture line `![description](address)` with its description, drops a line-start mark the reader draws (`## `, `### `, `- `, `> ` or `N. `), replaces every link `[words](address)` with its words and drops every `*`, using the same patterns as the marks reader (§B6), and returns the rest unchanged (migration `20261208000200`), so a numbered heading such as "## 1. Overnight oats" does not look like a price.
2. `private.no_prices` and `private.no_long_numbers` (Phase 4, unchanged) and the new `private.no_contact_text` run on that visible text, and on `title`, `summary`, `cover_alt` and the author's `name`, `role_title` and `bio`.
3. `private.no_contact_text(t)` refuses an email shape (`[^\s@]+@[^\s@]+\.[^\s@]+`) and an `@handle` (`(^|[^A-Za-z0-9_])@[A-Za-z0-9_.]{2,}`) (review S11).
4. Addresses are checked separately, each with its own function:
   - `private.blog_picture_ok(a)`: `^posts/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png)$`, stored relative to the bucket. Anything else, including a full web address, `..`, upper-case hex, `.jpeg` or `.gif`, is `bad_picture`.
   - `private.blog_link_ok(a)`: either `^https://[^\s()<>"'\\]+$` (lower-case `https://` only) or a site path `^/(?![/\\])[^\s()<>"'\\]*$`. Everything else is `bad_link`: `http://`, `javascript:` and `vbscript:` in any case, `data:`, `//host`, `/\host`, a leading space, `mailto:`, `tel:`. Contact links are refused as `contact_link`, since they carry a phone number or hide the real host (`private.blog_contact_link`): any `https://` address with a name before the host (an `@` before the first `/`, `?` or `#`), and any WhatsApp host, that is a host equal to or ending in `wa.me`, `wa.link` or `whatsapp.com` (so `web.`, `chat.`, `api.` and `www.` too), with or without a trailing dot, in any case. A picture mark `![description](address)` that is not alone on its own line is `bad_picture` (checked before the links). Any other `https://` address is allowed and relies on staff trust (a link's address is not checked for contact details). A look-alike such as `https://foodsfromcharis.com.evil.com` passes (it is an ordinary outside link, opened in a new tab, §B6.1).
5. Detail keys: `no_prices`, `no_long_numbers`, `no_contact`, `bad_link`, `contact_link`, `bad_picture`, `too_many_pictures`, `missing_picture` (publish rules only).

Dates such as `06/12/2026` stay refused (the long-number rule, as Phase 4): staff write the month as a word. The known rewordings are in PRD §B5.

#### B4.3 Addresses (slugs)

`private.blog_slug(t text, id uuid, kind text)` makes both post and author slugs, in SQL:

1. accents removed first (`é` to `e`, `ç` to `c` and so on, with a `translate()` over a fixed list of Latin letters with marks, since the `unaccent` extension is not installed), so "Crème brûlée" becomes `creme-brulee`; lower case; `&` becomes ` and `; apostrophes removed; every run of characters other than `a` to `z` and `0` to `9` becomes one `-`; leading and trailing `-` removed;
2. cut to 80 characters at the last `-` within 80 (or at 80 when there is none);
3. if the result is shorter than 3 characters, or is a reserved word (`author`, `authors`, `rss`, `feed`, `sitemap`, `page`, `topic`, `new`, `profile`, `index`, `admin`, `blog`), it becomes `post-` (or `author-`) plus the first 8 characters of the id;
4. if another row of the same kind already has it, `-2`, `-3` and so on is added (the base cut so the whole stays within 80), under a transaction advisory lock `'blog_slug:' || kind`, so two saves at once never take the same slug.

So there is no `slug_taken` refusal and no slug field to type. A post's slug follows its title until the first publish and is fixed after. An author's slug follows their name until their first post goes live (`blog_authors.slug_fixed`, set by any publish of their post, or by their being made author of a live post) and is fixed after.

### B5. Access and functions

#### B5.1 Access

- **RLS is on for all four tables.** `blog_posts`, `blog_post_events`, `blog_authors` and `blog_author_events` have one `admin_read` policy each (`(select public.is_admin())`) and `select` granted to `authenticated` only, as Website answers. No insert, update or delete grant for any browser role; no `anon` grant on any table or view; distributors get nothing.
- **Admin views:** `admin_blog_posts` (the list: post fields, the author's name, the name of who took it down, and the status line) and `admin_blog_post_events` (history with actor names), both `security_invoker` with `where is_admin()`; `select` granted to `authenticated`.
- **Signed out** may execute only the four public functions in §B5.3 (and the earlier phases' functions).
- **Storage** `blog-images`: §B8.

#### B5.2 Staff functions

Each is `security definer`, `set search_path = ''`, takes the locks first (`'blog_post:' || id`, then `'blog_slug:post'` when the slug may change, and `'blog_slug:author'` whenever a publish, or a save of a published post that changes `author_id`, fixes that author's slug), then checks `public.is_admin()` (aal2 and a live session, §5.2), writes the event in the same transaction and returns only what the caller may read.

**Order of answers** for an existing post: (1) no row with this `id` but a `deleted` event for it (a deleted draft) is `{result: 'gone'}`, for every function including a create with that `id`; (2) a **same-person repeat** is `done`: when the fields sent (for a save) equal the stored ones, or the post is already in the status asked for (for publish and take down), and the last change was made by the caller, the answer is `done` with the current version and no event, even if `expected_version` is older (a lost reply or a double tap); (3) `expected_version` not equal to the stored one is `stale`, with `by` and `at` (the admin words it differently when `by` is the caller, DESIGN §B3.8); (4) only with a matching version, a move the status does not allow is `invalid_status`; (5) the field rules; (6) the change and its event.

| Function | Does |
|---|---|
| `save_blog_post(id, fields jsonb, expected_version)` | Creates when no post has this `id` (`expected_version` null): status `draft`, `created` event. Otherwise updates (`expected_version` must match): draft rules for a draft, publish rules for the others (§B4.1), `edited` event with before and after. A repeated create with the same fields is `done` with the saved version; with other fields it is `stale`. A save that changes nothing is `done` with the same version and no event. `author_id` may be set to the profile of any **active** admin; a post whose author was removed keeps that author while `author_id` is unchanged (owner, D5); a new author that is not an active admin's profile is `{"author_id": "not_allowed"}`. The slug is remade from the title while `ever_published` is false. A save of a `published` post that changes `author_id` also sets `slug_fixed` on the new author, since their name is now on a live post |
| `publish_blog_post(id, expected_version)` | `draft` or `unpublished` to `published` under the publish rules; sets `last_published_at`; the first publish sets `ever_published` and `published_at` and fixes the post's slug; **every** publish sets `slug_fixed` on the post's author (so a taken down post published again with a new author fixes that author's slug too); `published` event |
| `unpublish_blog_post(id, expected_version)` | `published` to `unpublished`; `unpublished` event |
| `delete_blog_draft(id, expected_version)` | Only a `draft` (never published): deletes the row; `deleted` event holding every last value (Phase 2 `delete_draft_outlet` precedent) |
| `save_blog_author(fields jsonb, expected_version)` | The caller's own profile only: creates it (`expected_version` null) or updates it; `photo_path` must be under `authors/{caller}/`; text rules; the slug is remade from the name while `slug_fixed` is false; `created` or `edited` event |
| `my_blog_author()` | The caller's own profile, or null (for My blog profile and the Author default) |
| `admin_blog_author_choices()` | Profiles of active admins with a name, for the Author list, plus nothing else |

#### B5.3 Public functions

Each is called with GET on `rpc/...`, `security definer`, `stable`, `set search_path = ''`, reads only `published` posts and their authors' public fields, and sets `Cache-Control: public, max-age=300` on success and never on an error (as `website_answers()`). Unknown or bad arguments never raise: they return the empty answer.

| Function | Returns |
|---|---|
| `blog_posts(topic text default null, before_at timestamptz default null, before_id uuid default null)` | `{posts, more}`, newest `published_at` first, then `id` descending. With no `before_*` it returns up to 13 cards (PRD FR-60); with the `published_at` and `id` of the last card shown it returns the next 12 strictly after that card (**keyset paging**, so a post published between two loads never repeats a card or skips one). Each card's `published_at` is sent as Postgres writes it, with microseconds; callers keep it as that exact string and send it back unchanged, never through `Date` or `z.coerce.date()`, which would cut it to milliseconds and could repeat or skip a card. The query string is built with `URLSearchParams` (as `WhereTo/api.ts` does), so the `+` of the `+00:00` offset is sent as `%2B`; `blog.spec.ts` checks the Load more request carries the encoded value and returns the next cards. An unknown topic is treated as null; only one of the two `before_*` given returns `{posts: [], more: false}`. Each post: `id`, `slug`, `title`, `summary`, `topic`, `cover_path`, `cover_alt`, `published_at`, `read_minutes`, `author` `{slug, name, photo_path}` (the `id` is the keyset cursor's `before_id`) |
| `blog_post(slug text)` | **`null` (status 200) when no live post has this slug**, so callers can tell "not live" from a failure (review S3). Otherwise the post: the card fields plus `body`, `updated_at` and `author` `{slug, name, role_title, bio, photo_path}`, and `more`: up to 3 other live posts (same topic first, then the newest others) as cards |
| `blog_author(slug text, before_at timestamptz default null, before_id uuid default null)` | `null` (200) when the author has no live post or the slug is unknown. Otherwise `slug`, `name`, `role_title`, `bio`, `photo_path`, `post_count` (live posts), `posts` (12, keyset paged as `blog_posts`) and `more` |
| `blog_post_slugs()` | Every live post, newest first (at most 5,000): `slug`, `title`, `summary`, `published_at`, `updated_at`, `author_slug`, `author_name`. For the sitemap and RSS only |

`read_minutes` is worked out in SQL: words in the visible text (runs of non-space characters) divided by 200, rounded up, at least 1. Exact key sets are checked by pgTAP (§B11).

#### B5.4 How they answer

As Phase 2 and Phase 4: success `{result: 'done', id, version}` (and `slug` for posts); stale `{result: 'stale', id, version, by, at}`; a deleted draft `{result: 'gone'}`; wrong status `{result: 'invalid_status', status}`; field problems as error `invalid_fields` with details such as `{"title": "too_long"}`, `{"body": "no_long_numbers"}`, `{"body": "bad_link"}`, `{"cover_path": "missing_picture"}`, `{"author_id": "not_allowed"}`. The admin maps each to the words in DESIGN §B3.8.

### B6. The marks reader, the website and the admin

#### B6.1 The marks reader (owner, D1)

The pure reader in `packages/blog/marks.ts` turns post text into plain data blocks (`heading`, `subheading`, `paragraph`, `list`, `numbered`, `quote`, `picture`) with text runs (`text`, `bold`, `italic`, `link`). Each app keeps its own entry point and React renderer. The website keeps its URL routing helpers in its local `marks.ts`. Neither renderer creates an HTML string or uses `dangerouslySetInnerHTML`, so typed HTML appears as text.

- Marks: a line starting `## ` or `### `; `- ` and `1. ` list lines; `> ` quote lines; a line that is only `![description](address)`; inside text `**bold**`, `*italic*` and `[words](address)`. An unclosed mark is plain text. Blank lines separate blocks. Nothing else is special.
- A link whose address fails `blog_link_ok` (the same rule as §B4.2) is shown as its words only. A link to `https://foodsfromcharis.com/...`, `https://www.foodsfromcharis.com/...` or a site path is an in-app link; any other `https://` link opens in a new tab with `rel="noopener noreferrer"`. The host is compared exactly, so `foodsfromcharis.com.evil.com` is an outside link.
- A picture whose address fails `blog_picture_ok` is not shown.
- Linear time: the reader never backtracks, so 20,000 `*` characters finish in well under 50 milliseconds (tested).

#### B6.2 The shared fixture (reviews B1 and S10)

`tests/shared/fixtures/blog_marks.json` (added in PR 1 with the SQL functions) lists cases, each with the input, the expected blocks, and the expected SQL answers (`visible_text`, `link_ok`, `picture_ok`, `rules`, `read_minutes`). Both apps' marks entry points and the SQL `read_minutes` are asserted against it, so the admin's read time and the website's agree. Vitest checks both apps' `marks.ts` entry points against it; a `test:auth` test feeds the same cases to `private.blog_visible_text`, `private.blog_link_ok`, `private.blog_picture_ok` and the text rules on the local stack through `tests/auth/local.ts`'s `sql()` helper, so the website, the admin and the database cannot drift. The hostile cases include `javascript:`, `JavaScript:`, `java script:` split across a space, `vbscript:`, `data:text/html,...`, `HTTPS://` in capitals, `http://`, `//evil.com`, `/\evil.com`, a leading space, `https://foodsfromcharis.com.evil.com`, `mailto:`, `tel:`, `https://wa.me/234...`, `https://api.whatsapp.com/send?phone=...` and `https://WA.ME/...`, unclosed `**`, `*` and `[`, 20,000 `*`, a link inside bold, `<script>` and `<img onerror>` typed as text, a picture with a full web address, `posts/../x.jpg`, upper-case hex, `.jpeg`, eleven pictures, a phone number next to a picture, and ten pictures with random uuids (which must pass the number check).

#### B6.3 Website details

- `api.ts` fetches the public functions with `fetch` (no Supabase client), `cache: 'no-cache'` (past the browser's copy, as §F6.3), aborted at 8 seconds, and checks each reply with Zod. A failure shows the page's can't-load state; Try again fetches again.
- A post or author page whose function returns `null` shows the website's `NotFoundPage`.
- The Zod schemas keep `published_at` as a string (`z.string()`); dates for display are made from a copy, and Load more sends back the original string (§B5.3).
- Titles with `usePageTitle`: "The Charis Blog | Charis Foods", "{title} | Charis Foods", "{name} | Charis Foods".
- Pictures load from `{VITE_SUPABASE_URL}/storage/v1/object/public/blog-images/{path}`. Cards use the 640px card copy (`-card`), with `loading="lazy"`, `decoding="async"` and `width`/`height` set so nothing jumps; the post cover loads at once, using a `picture` source for the 640px card copy below 650px and the full cover on wider screens.
- Dates use `Africa/Lagos` ("3 December 2026"; on cards "3 Dec 2026").
- Copy link uses `navigator.clipboard.writeText`; when refused, the address is shown selected with "Copy this link".
- Share links: `https://wa.me/?text={title and address}`, `https://www.facebook.com/sharer/sharer.php?u={address}`, `https://x.com/intent/post?url={address}&text={title}`, all encoded, opened in a new tab with `rel="noopener noreferrer"`.
- Animation uses `useAos()` on DESIGN §B1's list only, with the page-scoped reduced-motion rule from Phase 4 (`.blogPage [data-aos] { opacity: 1 !important; transform: none !important; transition: none !important }`).

#### B6.4 Admin details

- Routes in §B2, the usual staff layout, phone cards under 650px and the sticky action bar on phones (as Outlets). `ui/Page`, `ui/Inputs`, `ui/useAction`, `ui/notice`, `ui/Load` and the confirm step are reused, with the standard words ("Nothing here yet.", "Loading…" as the other admin screens, "Saved.").
- Preview and the share card and blog card previews copy the website's card and reading styles into `blog.css` (the apps never import each other).
- The form keeps every typed field in React state through any refusal or failure; only a successful save replaces it with the saved row. A `beforeunload` prompt and the router's blocker ask before leaving with unsaved changes.
- The Author list reads `admin_blog_author_choices()`; a post whose author was removed shows that author as the chosen value with "(no longer on staff)". When `my_blog_author()` is null, the list still shows every colleague with a profile (starting empty, not on the writer), and beside it "Save your blog profile first." links to My blog profile; the writer can choose a colleague and publish, and typed text is kept.
- Copy the address uses `navigator.clipboard.writeText` and says "Address copied."; when the browser refuses, it shows "Copy this address: {address}" with the address selected, as the website's Copy link.
- Live posts show **Open the post** (a new tab) and **Copy the address**, with the pre-share line (DESIGN §B3.4); the old "Check the share card" name is not used.
- Load more passes the `published_at` and `id` of the last card shown (§B5.3).
- `pictures.ts` (§B8.2) shrinks and uploads, then the toolbar inserts `![description](posts/{uuid}.jpg)` on a line of its own, with a blank line before and after (a picture mark inside a line is refused as `bad_picture`).

### B7. The Worker (owner, D2)

#### B7.1 What it answers

Only `GET` and `HEAD` reach the script's logic; any other method goes straight to the built files.

| Address | Database call | Answer |
|---|---|---|
| `/blog`, `/blog/` | none | the built page with the blog home's title, description and share tags (fixed words) |
| `/blog/{slug}` (one part matching the slug pattern) | `blog_post(slug)` | §B7.2 |
| `/blog/author/{slug}` | `blog_author(slug)` | §B7.2 |
| `/blog/rss.xml` | `blog_post_slugs()` | RSS 2.0 of the newest 20, `application/rss+xml; charset=utf-8`, `Cache-Control: public, max-age=300` |
| `/sitemap.xml` | `blog_post_slugs()` | the real pages (§2), `/blog`, every live post and every author with a live post, `application/xml; charset=utf-8`, `Cache-Control: public, max-age=300` |
| any other `/blog/...` address | none | the built page with status 404 (the app shows "Page not found") |

The built page is fetched from the `ASSETS` binding as `/` (not `/index.html`, which the assets settings may redirect; review note), and checked in the release gate (§B7.6).

Every response the script serves itself (the pages above, the XML, the 503, and the other methods it hands to `ASSETS`) carries `x-charis-worker: 1`; a response served straight from the built files never does, so the release gate (§B7.6) and the `workers.dev` checks (§B10.1 step 3) can see which addresses ran the script first.

#### B7.2 Failure contract (review S3)

| The database call | Page answer | Sitemap or RSS answer |
|---|---|---|
| 200 with a post or author | 200, the page with its own tags, `Cache-Control: no-cache` | 200, the XML |
| **200 with `null`** | **404**, the built page (the app shows "Page not found"), `Cache-Control: no-store` | not used |
| no answer in 3 seconds, any other status (4xx, 5xx), a reply Zod refuses, or a missing or bad Worker variable | **200, the plain built page unchanged**, `Cache-Control: no-store`; one `console.error` line | 503 with `Retry-After: 300` |

So a database problem never turns a live post into a 404. The Worker keeps no cache of its own (fewer moving parts; traffic is small, §B10.4).

#### B7.3 Tags and escaping

`meta.ts` is pure: given the post, author or blog home data and `SITE_URL`, it returns the `<title>`, the `description`, `canonical`, `og:title`, `og:description`, `og:image` (the absolute public URL of the post's 640px cover copy, the author's photo, or `SITE_URL + '/logo512.png'`), `og:url`, `og:type` (`article` for a post, `profile` for an author, `website` for the home), `og:site_name` "Charis Foods" and `twitter:card` `summary_large_image`, as one HTML string escaped by its own `escapeHtml` (`&`, `<`, `>`, `"`, `'`). The blog home's tags are fixed: title "The Charis Blog | Charis Foods", description and `og:description` "Breakfast ideas, how our foods are made, and news from our kitchen in Port Harcourt.", `og:title` "The Charis Blog", `og:url` `SITE_URL + '/blog'`, `og:image` `SITE_URL + '/logo512.png'`. The handler uses `HTMLRewriter` only to remove the built page's `<title>` and `meta[name=description]` and append that string to `<head>`. The sitemap and RSS text come from `meta.ts` too, escaped by `escapeXml`. Every text is cut to its limit by the database already; no text is ever put in a tag unescaped.

#### B7.4 Configuration

`apps/website/wrangler.jsonc` (§11.4 step 1, with these additions):

```jsonc
{
  "name": "charis-website",
  "main": "./worker/index.ts",
  "compatibility_date": "2026-11-26",
  "keep_vars": true,
  "observability": { "enabled": true },
  "assets": {
    "directory": "./dist",
    "binding": "ASSETS",
    "not_found_handling": "single-page-application",
    "run_worker_first": ["/blog", "/blog/*", "/sitemap.xml"]
  }
}
```

If `run_worker_first` with a list of paths does not behave as expected in the release gate (vendor behaviour not yet checked), the fallback is `"run_worker_first": true` with the script passing every other address straight to `ASSETS`; the gate decides, and this file records the outcome in the Worker PR. **If the fallback is used,** every request to the website (pages and files) runs the script first: the cost check in §B10.4 counts all website requests against the free Workers plan's daily limit instead of blog requests only, and the way back in §B10.2 is the same (a rollback removes the script), but a broken script then affects every page, not only `/blog`, so the release gate also checks `/`, `/about` and a built file.

`observability` turns on Workers Logs, so the `console.error` lines in §B7.2 can be read in the Cloudflare dashboard; how long the free plan keeps them is not yet checked.

| Worker variable | Production | Local (`wrangler dev`) | Missing or bad |
|---|---|---|---|
| `SUPABASE_URL` | the production project address, set as a plain-text variable on the Worker in the Cloudflare dashboard (`keep_vars` keeps it through deploys); must start `https://` | `apps/website/.dev.vars`, written by `scripts/website-dev-vars.ts` from `.env.local` (git-ignored); `http://127.0.0.1` or `localhost` allowed only when `SITE_URL` is local | §B7.2: plain page, 503 for XML |
| `SUPABASE_PUBLISHABLE_KEY` | the publishable key (`sb_publishable_...`), public by design | from `.env.local` | same |
| `SITE_URL` | `https://foodsfromcharis.com` | `http://localhost:8787` | same |

No secret is used; production values live only in Cloudflare (CLAUDE.md).

#### B7.5 Tooling (review S4)

- **Two programs.** The root `tsconfig.json` excludes `apps/website/worker`; `apps/website/worker/tsconfig.json` (strict, `lib` ES2023 without DOM, `types` from the generated `worker-configuration.d.ts`) checks the folder; `npm run typecheck` runs both (`tsc -p tsconfig.json && tsc -p apps/website/worker/tsconfig.json`).
- **Only `index.ts` touches Worker globals** (`Env`, `HTMLRewriter`, `ExecutionContext`). `meta.ts` and `decide.ts` use only standard web types (`fetch`, `Request`, `Response`, `URL`, `AbortSignal`) and take what they need as arguments, so the Vitest tests import them under the root program (whose DOM types cover them) and they check under both.
- `npm run types:worker` runs `wrangler types` (wrangler pinned as a dev dependency) and the file is committed; the unit job regenerates it and fails on any difference (§B2).
- `HTMLRewriter` is not in Node, so the rewrite itself is proven by the release gate (§B7.6).

#### B7.6 Release gate (headless)

`tests/e2e/website-worker/blog-worker.spec.ts`, in the `website-worker` Playwright project (its own folder), explicitly headless (`headless: true` in the project): it builds the website, writes `.dev.vars` for the local stack, starts `wrangler dev --config apps/website/wrangler.jsonc` on port 8787 against the built `dist`, seeds (and afterwards removes) a live post whose title has `&`, `<`, `"` and `'`, a taken down post and an author, and checks: the live post's tags and escaping; status 404 and "Page not found" for the taken down post and an unknown slug; the author page tags; `/blog` tags; `/sitemap.xml` and `/blog/rss.xml` parse as XML in the browser (`DOMParser`, no `parsererror`), list the live post and not the taken down one; `/` and `/about` unchanged; a deep link such as `/blog/{slug}` loads the app and its script and stylesheet with their own content types; with `SUPABASE_URL` pointed at a closed port, a post address answers 200 with the plain page. It runs in CI in its own "Website Worker" job (§B2) and before every release that changes the Worker. Before the domain moves it is also run by hand against the `workers.dev` address with the production variables (§B10.1 step 3), reading only.

### B8. Pictures

#### B8.1 The `blog-images` bucket

| Rule | Value |
|---|---|
| Read | public (as `product-images`), so the website, the Worker and share previews can show pictures by address |
| Insert | admins only (`(select public.is_admin())`), and the name must match `posts/{uuid}.(jpg\|png)`, `posts/{uuid}-card.(jpg\|png)` or `authors/{auth.uid()}/{uuid}.(jpg\|png)` (an admin adds only to their own author folder) |
| Update, delete | none from any browser role; `upsert` refused |
| Size | 5 MB (`file_size_limit` 5242880), applied to the shrunk file |
| Types | `image/jpeg`, `image/png` |
| Admin listing | `select` for admins only (needed by the upload call), as `product-images` |

#### B8.2 In the admin (`pictures.ts`)

1. The picker accepts `image/jpeg,image/png,image/webp`. Another type (an iPhone HEIC photo, a GIF) gets the PRD FR-69 words; a file over 20 MB is refused before it is read.
2. The picture is drawn onto a canvas at most 1600 pixels wide (never enlarged) and saved as JPEG at quality 0.85, or PNG when the original is PNG; a cover also gets a 640px card copy the same way; an author photo is saved at most 400 pixels wide.
3. Over 5 MB after shrinking is refused with the PRD words; the bucket refuses it too.
4. Upload to `posts/{new uuid}.{ext}` (and `posts/{new uuid}-card.{ext}`) or `authors/{user id}/{new uuid}.{ext}`, where `{ext}` follows the saved type (`jpg` for JPEG, `png` for PNG), without upsert. A failed upload changes nothing else on the screen.
5. Only then does the form set `cover_path` or insert the picture mark.

Unused files (a picture removed from a post, a replaced cover) stay in the bucket (as receipts, §1.1); a file that must go is removed by hand (§B9).

### B9. Personal data, backup and restore

- **Kept by owner decision (D5):** a blog author's name, role, bio and photo stay on their posts and author page after they leave Charis. My blog profile says so before they save (PRD FR-68).
- **Removal path (review S6):** the lead developer, recording each step in a dated note kept with the owner notices (§7):
  1. **A wrong or unconsented picture in a post:** staff remove it from the post (or take the post down) at once; the lead developer then deletes the file, and its card copy, **through the Storage API** (SQL leaves files behind); its public address then stops working.
  2. **A wrong or unconsented author photo:** the lead developer sets that profile's `photo_path` to null and clears the path from its `blog_author_events.changes`, with `set local charis.personal_data_removal = 'on'` as `postgres` (the bypass `keep_fixed` honours), then deletes the file through the Storage API.
  3. **A person named in a post who asks to be removed** (not an author): staff edit the post; the lead developer clears the old words from that post's `blog_post_events.changes` under the same setting.
  4. **Any other request about an author's own profile** is the owner's decision (D5 keeps it); if the owner agrees, the same steps replace the name, role and bio with "Former Charis staff".
  5. **A post row itself is never removed by hand.** Taking down, editing and the steps above cover every case found; if the law ever requires a post row to go, that is a new decision for the owner and a migration, not a hand step.
- A taken down post's pictures keep working at their addresses until deleted by step 1; this is accepted (they were public before).
- **Backup:** Supabase's backups do not include stored files, so blog pictures are not backed up (as receipts and records, §8). Staff keep every original photo in Charis's shared photo folder.
- **After a restore:** posts, profiles and history changed since the backup are lost; an admin re-checks the Blog list against the website and staff re-enter lost changes from the history they remember or the live site's last state; a post whose picture was uploaded after the backup may point at a file that still exists (fine) or a cover added and lost (re-upload). Live posts since the backup come back as drafts or missing, so the admin publishes again what should be live.

### B10. Release

#### B10.1 Order

The four PRs are expected to merge **before launch**, so the steps follow §11.1 (if Phase 6 merges after launch, step 1 is a normal "Releases after launch" `db push` and steps 2 and 3 are a normal release):

1. **Migration:** before applying `20261209000100_blog_validation.sql` to a target with existing blog tables, run [`scripts/blog-upgrade-preflight.sql`](../scripts/blog-upgrade-preflight.sql) on that target with an approved database operator connection whose existing privileges can read every blog post. The script uses a read-only transaction and stops if row-level security could hide rows. Stop the release if the script reports an error or returns any rows. Use the returned post IDs and field names to find the posts in the staff blog editor. Staff correct the listed fields and save each post in its current status. Run the script again and apply the migration only after it returns zero rows. On a new empty project, the initial blog migration creates the tables with no posts to repair. The migrations ride launch step 3's `supabase db push`. The Phase 6 grants and bucket are part of `check:auth` (§11.1).
2. **Worker variables:** `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `SITE_URL` are set on the `charis-website` Worker when it is created (§11.4 step 2), before its first deploy, so the first release already has them.
3. **On `workers.dev`, before the domain moves** (§11.4 step 3): the lead developer runs the release gate's read-only checks (§B7.6) against the `workers.dev` address: `/blog` tags, `/sitemap.xml` and `/blog/rss.xml` valid XML, an unknown slug giving 404, `/` and `/about` unchanged. There may be no live post yet, so a post's tags are checked in step 6.
4. **Domain:** §11.1 step 9 (9b: §11.4 steps 4 to 6, attach the domain) attaches `foodsfromcharis.com`. The portal's footer switch stays off (the website's is already on).
5. **First posts:** staff write and publish them (owner, D4 Q12); they are live by address only.
6. **Hand checks after §11.1 step 9 (9b: §11.4 steps 4 to 6, attach the domain) and before the switch**, recorded on the release PR with the date by the lead developer: the share card of one post on WhatsApp and Facebook (title, summary, picture), pasting the `foodsfromcharis.com` address; the uptime keyword checks in §B10.3 added and seen to pass and fail once; the timing check in §B10.4; `curl -i` on `rpc/blog_posts` showing the 5-minute header; a picture uploaded from a real iPhone (Safari) and a real Android phone; the screen-reader pass and the colours (PRD §B9).
7. **Switch:** the website's `showFooterBlog` is already on (owner, 7 December 2026, §B12 item 78); the launch release turns on the portal's `showFooterBlog` in `apps/portal` at step 9, when the portal's links to `foodsfromcharis.com/blog` reach the new site.

#### B10.2 Way back

The first Phase 6 migrations only add. `20261209000100_blog_validation.sql` replaces the `blog_posts_live_complete` check with a stricter one, replaces `save_blog_post`, `publish_blog_post`, `unpublish_blog_post`, `delete_blog_draft`, `private.blog_clean`, `private.blog_body_problem` and `private.blog_lock_post`, and adds `private.blog_lock_post_id`. If it ever blocks a legitimate save after an app rollback, the way back is a new forward migration that restores the previous check and every function that migration replaced, from `20261208000100_blog.sql` (§11.1 step 8); migrations are never reversed by hand. A bad admin or website release is rolled back by Worker (§11.1 step 8); a Worker script failure falls back to the plain page by itself (§B7.2), and a rollback of the website Worker removes the script with the release. With the `run_worker_first: true` fallback (§B7.4) a script that throws would break every page, so the way back is the same rollback, done at once. A wrong post is fixed or taken down in the admin. Abuse of the public functions is stopped as Phase 2's: a migration revokes `anon` execute on them, and the blog pages show their can't-load state.

#### B10.3 Watching it

- **Uptime keyword checks** (beside Phase 2's and Phase 4's): `https://foodsfromcharis.com/blog/{a live post}` contains `property="og:title"` with that post's title, and `https://foodsfromcharis.com/sitemap.xml` contains `<urlset`. The live post for the check is one Charis means to keep live; if it is ever taken down, the check is moved to another live post the same day.
- **Failure table** (§11.1 "When something breaks") gains: "Blog share cards, sitemap or RSS failing (Phase 6): shared posts show the plain site card, or the sitemap or RSS answers 503: uptime keyword checks; staff's pre-share check: read the Worker's `console.error` lines in Workers Logs (§B7.4), check the Worker variables and the last website release; roll the Worker back if the release broke it."
- **The weekly look** notes the number of live posts (PRD §B1).

#### B10.4 Timing and load

- A change shows within about 10 minutes (owner, D3): the public functions' 5-minute `Cache-Control` may be honoured by a shared cache between Supabase and the reader, and the website fetches past the browser's own copy. Before the switch, the lead developer times one real edit on a live post; if it is over 10 minutes, check the response headers and shorten `max-age`.
- Expected load: a few hundred blog page views a day; each post or author view is one Worker run and one small database read, well inside the free Workers plan and the existing Supabase plan. Phase 6 adds no fixed cost. With the `run_worker_first: true` fallback (§B7.4) every website request (pages, scripts, pictures in `dist`) counts as a Worker run; the Worker PR then checks the website's daily requests against the free plan's daily limit and records the result, and the owner is asked before any paid plan.

### B11. Tests

Every test runs on the local stack; browser tests are explicitly headless.

| Where | Proves |
|---|---|
| `supabase/tests/blog.test.sql` | The order of answers (§B5.2): a deleted draft's id `gone` for every function, a create with that id included; a stale version refused as `stale` before any status check (a stale publish of a live post is `stale`, not `invalid_status`); `invalid_status` only with the current version; same-person repeats of save, publish and take down `done` with no new event, and the same repeat by another admin `stale`; keyset paging (13, then 12, with a post published between the two calls not repeating or skipping a card, for `blog_posts` and `blog_author`); topic values; the author slug following the name until the first live post and fixed after, fixed for a new author when a live post's author is changed, and fixed for the new author when a taken down post is published again with another author; accents ("Crème brûlée" to `creme-brulee`) for posts and authors; `last_published_at` on re-publish with `published_at` unchanged. Every length one under, at and one over (title 2/3/90/91, summary 9/10/200/201, cover description 2/3/150/151, body 199/200 at publish and 20,000/20,001 always, name 1/2/60/61, role 60/61, bio 300/301, slug 2/3/80/81 through long and short titles); every field required to publish missing in turn; the status matrix (§B3.3: 3 statuses by 4 actions, each refusal changing nothing and writing no event); the slug made, followed while a draft, fixed after publish, kept on re-publish, reserved words, the `-2` suffix; `published_at` never changing; text rules on visible text only (the fixture's rule cases, ten random-uuid pictures passing, a phone number beside a picture refused, an email and an @handle refused in every text field); `bad_link`, `bad_picture`, `too_many_pictures` (10 allowed, 11 refused), `missing_picture` at publish and not in a draft; events written once with before and after, never changed or deleted; nothing-changed save; repeated create; stale; author choice (an active admin's profile allowed, a removed admin's refused as a new choice and kept when unchanged); `read_minutes` for 199, 200 and 201 words; Lagos-midnight `published_at` values ordered right |
| `supabase/tests/blog_access.test.sql` | The access matrix: signed out, a signed-in person with no profile, pending, approved and closed distributors, an admin without `aal2`, an admin with it, a removed admin and a revoked session, by every table, view, staff function and public function, by post status (draft, published, unpublished); public functions returning only published rows and exactly their keys; an author with posts in each status (only live counted); an author with no live post giving `null`; a removed admin's live posts still shown; the grants list and `proconfig` of every function; the four functions in the signed-out list |
| `tests/auth/blog_rules.test.ts` | The shared fixture (§B6.2) through the SQL functions |
| `tests/auth/blog_cache.test.ts` | Real GET on the four public functions: the 5-minute header on success, none on an error (as `answers_cache.test.ts`) |
| `tests/auth/blog_concurrency.test.ts` | By two different admins, or with different fields: two saves of one version (one `done`, one `stale`), two publishes at once (one `done`, one `stale`); by the same admin with the same fields: two saves at once both `done` with one event; publish against take down; two drafts with the same title published at once (different slugs); delete draft against publish |
| `tests/auth/blog_storage.test.ts` | The bucket: signed out and a distributor refused; an admin into `posts/` allowed; another admin's `authors/` folder, a bad name, `.gif`, `.jpeg`, `image/heic`, `image/webp`, exactly 5 MB allowed and one byte over refused, update, delete and upsert refused; public read works; `product-images` unchanged |
| `tests/shared/blog_marks.test.ts` | Both apps’ `marks.ts` entry points against the fixture, at 100% coverage, including the 20,000 `*` time limit |
| `tests/shared/blog_worker.test.ts` | `meta.ts` tags and escaping of `&<>"'`, sitemap and RSS text; `decide.ts` with a stubbed fetch and fake timers: 200 with a post, 200 `null` (404), 401, 500, a 3-second time-out, a bad reply, missing and non-https variables (plain page, 503 for XML) |
| `tests/shared/footer_switch.test.ts` | The website `showFooterBlog` on and the portal's off; each footer with Blog off and on, with the exact link list and addresses |
| `tests/e2e/admin/blog-upload.spec.ts` (admin-desktop, admin-phone, and `admin-safari` on WebKit) | Upload a JPEG, a PNG and a WebP: shrunk, saved as JPEG or PNG with the matching extension, card copy made; HEIC and over-20 MB refused with their words |
| `tests/e2e/admin/blog.spec.ts` (admin-desktop, admin-phone at 375px) | Write, preview equal to the fixture, the Distributors and supermarkets reminder, each refusal beside its field, Publish and its words, edit live and its words, take down, publish again, Delete draft from the Draft panel, "This post is already deleted.", a stale save (by someone else and by the same person, each with its words) and an offline save keeping every typed field, a writer with no profile seeing "Save your blog profile first", Open the post and Copy the address, history before and after, My blog profile and its words, a removed admin not in the Author list, no side scroll and the sticky bar at 375px |
| `tests/e2e/website/blog.spec.ts` (website-desktop, website-phone) | Home: all live posts as cards, one live post showing no "Latest from Charis" section, 13 posts with no Load more and 14 with one, a post published between two loads not repeated, and seeded posts with non-zero microseconds in `published_at` (two a microsecond apart) with no card shown twice; Load more sends the cursor URL-encoded (`%2B` for the offset's `+`), checked on the request, and the next cards come back, with a post whose `published_at` has microseconds and a `+00:00` offset; all topic tags and ignored topic query; loading, empty, can't load and Load more failing (routes stubbed); a post with every mark, HTML shown as text, in-app and outside links, a bad link as text; read time; More from Charis with 0, 1 and 3 others; author page count, an author with no live post and a taken down post giving "Page not found"; share link addresses and Copy link; Lagos dates; lazy card pictures; Ask Charis never covering a `data-bottom-cta` at 375px (the Phase 4 sweep); exactly DESIGN §B1's animated items, none with reduced motion; no side scroll at 375, 768 and 1440px; no prices or long dashes in our words |
| `tests/e2e/website/pages.spec.ts`, `tests/e2e/portal/layout.spec.ts` | Footer lists with the switch off (no Blog) |
| `tests/e2e/website-worker/blog-worker.spec.ts` (`website-worker`) | The Worker release gate (§B7.6) |

**Test data:** PR 1 adds `tests/e2e/framework/blog.ts`, which deletes a test's own posts and their events (found by the unique token in the post's title) and its files, with the removal setting as `postgres` (as `answers.ts`), so an interrupted run can be cleaned. `blog_authors` rows are keyed by `user_id`, not a token: PR 1 also extends `tests/auth/local.ts`'s `removeEverythingSql` so that, for a test person, it deletes the `blog_posts` (and their `blog_post_events`) whose `author_id` or `created_by` is that person, then their `blog_author_events` and their `blog_authors` row (with the removal setting) **before** their `admins` row, which the foreign key needs. Tests find rows by their own token or user, never by position or count. `tests/README.md` gains the AC rows as each PR lands.

### B12. Decisions and builder's choices

| Decision | Source |
|---|---|
| The blog at `foodsfromcharis.com/blog` in `apps/website`; staff write in the admin | Owner, 6 December 2026 |
| D1: two copies of the marks reader with one shared fixture; no change to the website boundary | Owner, 6 December 2026. **Superseded** on 10 December 2026: one pure marks reader in `packages/blog/marks.ts`, used by the admin preview and the website, with no imports of its own; the website still imports nothing from `packages/shared` (owner, 10 December 2026) |
| D2: the website Worker script for share tags, sitemap and RSS (new machinery, approved) | Owner, 6 December 2026 |
| D3: changes show within about 10 minutes, and screens say so | Owner, 6 December 2026 |
| D4: the 12 answers in PRD §B12 | Owner, 6 December 2026 |
| D5: former staff keep name and photo; a removal path for wrong or unconsented pictures | Owner, 6 December 2026 |
| D6: no second check on Distributors and supermarkets posts; a reminder in the template | Owner, 6 December 2026 |
| D7: the portal footer gets Blog with the website's, behind its own switch | Owner, 6 December 2026 |

**Builder's choices** (from the review's recommended options; the owner can change any):

1. **Visible text only** for the price, number and contact checks; link and picture addresses checked separately; pictures stored relative to the bucket (§B4.2; B2).
2. **Characters** are the one length unit; minimums and needed fields apply at Publish and to saves of published or taken down posts; a draft needs only a title (§B4.1; S1). The body needs at least 200 characters to publish (the investigation's 50 was too short for a post).
3. **Status `unpublished`** for Taken down; it stays Taken down, can be edited and published again; `published_at` is kept and shown (§B3.3; S1, S2).
4. **A never-published draft can be deleted** (Phase 2 `delete_draft_outlet` precedent), so junk drafts do not pile up; its history stays in the database, and no screen shows it. Simpler for one staff member than a list that only grows (S2). **No other post is ever deleted** (also the builder's choice, not part of D4); a post row is never removed by hand (§B9).
5. **Author** can be any active admin's profile, so one staff member can post what a colleague wrote on paper; the choice is in the history. A removed admin stays on their posts (D5) but cannot be newly chosen (S1).
6. **Slugs** `^[a-z0-9]+(-[a-z0-9]+)*$`, 3 to 80 characters, made in SQL with accents removed, reserved words and a number suffix, so there is no slug field and no slug refusal; a post's follows its title and an author's follows their name until the first live post, then both are fixed (§B4.3; S1; round 1 of PR #66).
7. **Edit history keeps before and after** for title, summary, body, cover, cover description, topic, author and slug, with no restore button (§B3.4; S7).
8. **`blog_post` and `blog_author` return 200 `null` when not live;** the Worker answers 404 only then, and otherwise the plain page with `no-store`; `blog_post_slugs()` feeds the sitemap and RSS (§B5.3, §B7.2; S3).
9. **Worker tooling:** its own tsconfig, `wrangler types`, pure `meta.ts` and `decide.ts` tested in Node, and a headless `wrangler dev` release gate; variables in the Cloudflare dashboard with `keep_vars`; release order, uptime keyword checks and a failure-table row (§B7, §B10; S4).
10. **No Worker cache** of its own: the database's 5-minute header and the 10-minute promise are enough at this traffic (§B7.2).
11. **Email and @handle check** for all blog text (§B4.2; S11).
12. **Pictures:** JPEG, PNG or WebP in; JPEG (or PNG) out at most 1600px wide, with a 640px card copy for covers; 5 MB applies to the shrunk file; HEIC and over-20 MB refused with set words; the bucket takes only JPEG and PNG (§B8; S9, S15).
13. **Colours and shapes:** `#696666` for every readable small text (meta, dates, labels, card text), never `#9A9A9A` or `#CAC3AB`; DESIGN radii (15px buttons and fields, 40px cards, pills `--radius-pill`) (DESIGN; S12).
14. **Ask Charis:** blog main buttons carry `data-bottom-cta` and the Phase 4 375px sweep covers the blog pages (S16).
15. **States:** designed loading, empty, can't-load and Load more failure states on the website; typed text kept on every refused or failed admin save (S15).
16. **Outcome line:** live posts counted at the weekly look (PRD §B1; S14).
17. **Numbering:** FR-60 to FR-69 and AC-60.x to AC-69.x (Phase 4 used the 40s, Phase 5 the 50s).
18. **In-post pictures, topic buttons and share links do not animate** (the reading column stays calm); only DESIGN §B1's list does.
19. **Order of answers and repeats** (round 1 of PR #66): `gone`, then same-person repeat as `done`, then `stale`, then `invalid_status`, then field rules (§B5.2).
20. **Keyset paging** for the blog and author lists (§B5.3).
21. **Topic values** are the address words, stored as they appear in `?topic=` (§B3.2).
22. **WhatsApp chat links refused** in posts, as `contact_link` (round 1 of PR #68 widens it to every WhatsApp host and to addresses with a name before the host); other `https://` addresses rely on staff trust (§B4.2).
23. **"Live again since"** in the admin for a re-published post, from `last_published_at`; readers keep seeing and ordering by the first publish date (§B3.2).
24. **Picture extension follows the saved type** (§B8.2).
25. **Worker logs on** (`observability`), and the `run_worker_first: true` fallback's cost and way back stated (§B7.4, §B10).
26. **Stale replies also carry `by_me`** (true when the caller made the last change), so the admin picks the DESIGN §B3.8 words without comparing names (PR 1).
27. **More detail keys:** `required`, `too_short`, `too_long` and `invalid` (an unknown topic) beside §B4.2's; a picture with an empty description and an author photo outside `authors/{caller}/` are `bad_picture`; an author photo's file is not checked for existence (PR 1).
28. **Marks patterns** (the contract for PR 2 and PR 3, written into `blog_marks.json`'s `about` and its expected blocks): a picture is a whole line `![description](address)` (spaces or tabs around allowed); a link is `[words](address)` with non-empty words and an address with no space or `)`; bold `**x**` and italic `*x*` hold no `*` and no line break and may hold links; lines of one paragraph or quote are joined with a line break; consecutive lines of one kind make one block (PR 1).
29. **Slugs also drop combining accent marks** (U+0300 to U+036F) before the `translate()`, so tone marks typed as separate characters go too ("Adébáyọ̀ Ọlá" to `adebayo-ola`); the `post-`/`author-` fallback takes `-2` like any other slug when two ids share their first 8 characters (PR 1).
30. **Typed public arguments:** a malformed `before_at` or `before_id` is refused by the API with 400 and no cache header before the function runs; "bad arguments" in §B5.3 means well-typed values that match nothing (PR 1).
31. **An id that never existed** answers the error `not_found` from publish, take down and delete draft (a save creates it) (PR 1).
32. **`admin_blog_posts`** gives `status_line` worded in SQL with Lagos dates ("Taken down {date} by {name}" uses the admin's display name), `author_on_staff` (for "(no longer on staff)"), `unpublished_by_name`, `last_changed_at` and `last_changed_by`; `published` and `unpublished` events carry empty `changes`; `save_blog_author` answers `{result, id, version}` and `my_blog_author()` gives the slug (PR 1).
33. **Table checks back the rules:** a live or taken down row must hold every publish field and 200 characters, the first-publish fields are set together, and only a taken down row has `unpublished_at` (PR 1).
34. **`database.types.ts`:** `expected_version` of `save_blog_post` and `save_blog_author` is edited to `number | null` after `db:types`, as `save_website_answer`'s, since a create sends null (PR 1).
35. **Draft minimums** (review of PR #68, Option A): a draft checks only the title's minimum; the summary and cover description minimums apply at Publish and on every save of a published or taken down post, matching PRD FR-66, AC-66.1 and choice 2 (§B3.2, §B4.1).
36. **Contact links** (review of PR #68; owner rule, no contact details on the public site): an https address with a name before the host, or any WhatsApp host (`wa.me`, `wa.link`, `whatsapp.com` and their subdomains, trailing dot or not, any case), is refused with its own key `contact_link` and its own words (DESIGN §B3.8) (§B4.2).
37. **A picture mark inside a line** is `bad_picture`, checked before the links; the toolbar always inserts a picture on its own line (§B4.2, §B6.4).
38. **Every staff function checks the admin first** (`private.require_admin()` before any lock), so a non-admin is refused as not staff before any `gone` or `not_found` answer (review of PR #68).
39. **Cards carry `id`**, which callers send back as `before_id` with the card's `published_at` (review of PR #68, §B5.3).
40. **Share and copy addresses use the page's own origin** (`window.location.origin` + `/blog/{slug}`), so they are `https://foodsfromcharis.com/blog/{slug}` once the domain moves and the local address in tests (PR 3).
41. **Blog pages reuse the Phase 4 page parts** (`forPage__top`, `forPage__band`, `forPage__side`, `PageButton`, which gains an optional `aria-label` for "Read the post: {title}"); the top photo does not animate, since DESIGN §B1 does not list it; the closing band's photo is the Oats Cereal Mix pack (`Oats1.png`) and the blog home's top photo is the About Us photo, until Charis supplies others (PR 3).
42. **The post and loading pages start 200px down (140px on phones)** as DESIGN §B1's page-top spacing, so the "All posts" link clears the website header, which sits over the page (PR 3).
43. **The website's marks test is its own file**, `tests/shared/blog_marks_website.test.ts`, so PR 2 (the admin copy) and PR 3 do not edit one file in parallel; both read `tests/shared/fixtures/blog_marks.json` (PR 3).
44. **`Marks.tsx` and `marks.ts` are imported with their extensions** (`./Marks.tsx`, `./marks.ts`), since on a case-insensitive disk `./Marks` and `./marks` name the same file (PR 3).
45. **Short dates read "Sep"**, not the newer "Sept" that `en-GB` gives, to match "3 Dec 2026" (PR 3).
46. **An unknown `?topic=` is not sent** to `blog_posts` at all (All posts is chosen on the page), and Load more failing replaces the Load more button with the failure line and Try again under the cards already shown (PR 3).
47. **`--success` (`#2E7D32`) joins the website's colour tokens** in `index.css`, for "Link copied." (PR 3).
48. **Picture captions:** a post picture shows its description under it only when it is 1 to 119 characters; it is always the picture's `alt` (PR 3).
49. **Website browser tests seed rows as `postgres`** with a fresh staff member per test as the author (removed afterwards with their posts and profile), and check first that no other live post is in the stack, since the blog home lists every live post (PR 3).
50. **The blog switch also covers the header's About menu** (PR 3, after #67): #67 put Blog in the About dropdown and the phone menu, pointing at the old `http://blog.charisfood.com`. FR-63 removes that address and shows Blog only once the first posts and the Worker are live, so the menu's Blog item now goes to `/blog` in the same tab and shows only when `showFooterBlog` is on; with the switch off, About holds About Us alone. In #67's five-column footer, Blog sits in Company between About Us and Contact Us behind the same switch (PR 3).
51. **Card hover moves only the picture** (review of PR #69; owner rule, text never moves): the card keeps its border and shadow change, and its cover picture grows slightly inside its frame; the words do not move, and with reduced motion nothing moves (PR 3).
52. **A late Load more is dropped** when the topic, the author or Try again has started a new load since it was asked; while it waits the pill reads "Loading more posts" (review of PR #69) (PR 3).
53. **Links to the Worker's addresses** (any site path ending `.xml`, such as `/sitemap.xml` and `/blog/rss.xml`, also as a full `foodsfromcharis.com` address) open as an ordinary page load in the same tab, since the single-page app has no route for them (review of PR #69) (PR 3).
54. **The admin uses a data router** (`createBrowserRouter` with one `*` route around the existing `<Routes>`), because React Router's `useBlocker` needs one; nothing else in the admin changes (PR 2).
55. **Blog screens call the functions directly** and map `done`, `stale`, `gone` and `invalid_status` themselves, instead of `useAction`, since its shared reply schema and stale words do not cover `gone`, `invalid_status` or `by_me` (PR 2).
56. **Publish saves first:** pressing Publish (or Publish again) with unsaved changes, or on a new post, saves under the draft rules, then asks with the real address; the publish confirm uses the PRD words with Not yet and Publish (PR 2).
57. **Confirm cancel words:** the shared `Confirm` gains an optional `cancel` label (default "Go back"), so the blog confirms say Not yet, Keep it live and Keep it (PR 2).
58. **Phone bar:** at 375px the main buttons (Save draft, Publish, Save changes, Publish again) sit in the sticky bar at the bottom; Preview, Delete draft, Open the post, Copy the address and Take down stay in the side panel under the form (PR 2).
59. **Preview links open in a new tab** in the admin, both in-app and outside ones, so a click never leaves the writing screen; the website (PR 3) opens in-app links in the same tab (PR 2).
60. **Link and Picture toolbar buttons** ask in a small panel under the toolbar (address, or the picture's description of 3 or more characters) rather than a browser prompt; a link address failing `blog_link_ok` is refused there with the `bad_link` words (PR 2).
61. **Field words not in DESIGN §B3.8:** an unknown topic or author choice is "Choose one from the list."; a missing name uses the length words; the post's `too_long` is "Use up to 20,000 characters." (PR 2).
62. **`Preview.tsx` and `Toolbar.tsx` and `leave.tsx`** join the §B2 file list in `apps/admin/src/blog/`: the reading, share card, blog card and author box previews, the marks toolbar, and the leave prompt (PR 2).
63. **Publish confirm and edits** (review of PR #70): any field change closes the publish confirm, the fields are locked while it is open or a call is running, and Publish publishes exactly what the confirm names (unsaved changes are saved first and the confirm asked again). Reload after a stale answer goes through the leave prompt, so unsaved text is never dropped without a yes (PR 2).
64. **Toolbar inserts read the selection when they insert**; a picture goes on its own line after the selection and never replaces chosen words; a link address has its scheme lower-cased before the check (PR 2).
65. **"To publish, add:"** names the form's own labels and uses the publish limits (Short summary under 10, Describe the cover picture under 3, the post under 200 characters) (PR 2).
66. **Wrangler 4.166.0** is the pinned dev dependency (released 20 November 2026, the newest at least two weeks old when PR 4 was built) (PR 4).
67. **Compatibility date `2026-11-26`** in `apps/website/wrangler.jsonc` (first drafted as `2026-11-30`): the pinned Wrangler's runtime supports dates up to 2026-11-26 and `wrangler dev` refuses a later one, so the gate could not run a file with the later date. The §B7.4 snippet and §11.4 step 1 now say `2026-11-26` too, a main doc edit covered by the owner's Phase 6 build mandate of 6 December 2026 (ARCHITECTURE, DESIGN and CLAUDE.md edits approved for Phase 6); the portal and admin snippet in §11.1 keeps `2026-11-30` until their launch Wrangler is pinned, which checks it the same way.
68. **`types:worker` ignores `.dev.vars`** (`--env-file /dev/null`), so a local `.dev.vars` never changes the committed `worker-configuration.d.ts`; `Env` holds only `ASSETS`, and `decide.ts` reads the three variables from the whole `env` through Zod (PR 4).
69. **The generated `worker-configuration.d.ts`** is left out of lint and of the long-dash walk: it is Cloudflare's text (it holds long dashes in its comments), not ours; the walk covers every other worker file and `wrangler.jsonc` (PR 4).
70. **Gate servers:** `test:website-worker` sets `CHARIS_WORKER_GATE=1`, under which `playwright.config.ts` starts only two `wrangler dev` servers (8787 with `.dev.vars`; 8788 with `.dev.vars.closed`, whose database address is the closed `http://127.0.0.1:9`, given by absolute path to `--env-file`) and offers only the `website-worker` project; without it the config is unchanged, so the portal and admin previews are not needed for the gate and a plain `playwright test` never runs the gate without its servers. `scripts/website-dev-vars.ts` writes both files and refuses a non-local database (PR 4).
71. **Addresses:** a post or author address may end in one `/`; a slug must match the pattern and be 3 to 80 characters; any other `/blog/...` address is a 404 with no database call (PR 4).
72. **Headers:** the blog home, like a post or author, is `no-cache`; the 404 and the plain page are `no-store`; the built page's `etag`, `content-length` and `last-modified` are dropped when the script serves it; the 503 body is a short plain-text line (PR 4).
73. **Tags:** an author with no bio is described as "Posts by {name} on the Charis Blog."; a post's `og:image` is the 640px card copy; the database is asked with GET and only the `apikey` header (PR 4).
74. **Sitemap and RSS:** `lastmod` only on posts (from `updated_at`); RSS items carry `guid`, `dc:creator` and `pubDate` (from `published_at`), and the channel an `atom:link` to itself (PR 4).
75. **`run_worker_first` path list kept:** under local `wrangler dev` 4.166.0 the gate saw `x-charis-worker: 1` on `/blog`, `/blog/`, post, author and other `/blog/...` addresses, `/blog/rss.xml` and `/sitemap.xml`, and no such header on `/`, `/about`, `/where`, `robots.txt`, `logo512.png` and the built script, so only the listed addresses ran the script and the §B7.4 fallback is not used; Cloudflare's own behaviour is checked the same way at §B10.1 step 3 (PR 4).
76. **The Worker folder's lint rule** also forbids importing the portal, the admin, `packages/shared` and `apps/website/src` (PR 4).
77. **`x-charis-worker: 1`** on every response the script serves itself (§B7.1), including the other methods it passes to `ASSETS`, so a path-list `run_worker_first` can be told from `true` by headers alone; it carries no data (PR 4).
78. **The website's blog link is on now** (owner, 7 December 2026: "link the blog to the about us and footer"): `showFooterBlog = true` in `apps/website`, so Blog shows in the About menu (desktop and phone) and the footer's Company column, going to `/blog`. The portal's switch stays off until launch step 9, because the portal links to the live `foodsfromcharis.com`, which is the old site until the domain moves. The website is not live until the domain moves, so nothing public changes yet; §B10.1 step 7 and items 50 and the tests follow this.
79. **The blog home is only the list of posts** (owner, 7 December 2026, looking at `/blog`: "we dont need all this" … "we just need the all posts the page is too noisy"): `BlogHome.tsx` keeps the page heading and shows every live post as a card, newest first (the newest post is the first card). The lead line, the top See our products pill, the topic buttons and the featured "Newest post" block are gone, and the home no longer reads `?topic=` (the website calls `blog_posts` with only the `before_*` cursor). The first call's up to 13 posts are all shown as cards, then Load more adds 12 at a time with the same keyset cursor (the last card's `id` and exact `published_at`) and the same generation guard. The database is unchanged: `blog_posts` still takes `topic`, posts still carry one (chosen in the admin, shown as the card tag), and the Worker's share description for `/blog` is unchanged. This replaces the topic filter in §B1, "the first is the featured one" in §B5.3, the featured cover in §B6.3 and the home topic and featured checks in §B11; item 46's unknown-topic rule no longer applies to the home. The mockups are superseded on these points (PRD FR-60, DESIGN §B2.1).
80. **Readers' text drops the marks** before the text rules: line-start `## `, `### `, `- `, `> ` and `N. ` marks and every `*`; a lone `# ` is not a heading in the reader, so "# 500" is still refused; the marks reader's `visibleText` and the fixture follow (found publishing the first real post, 7 December 2026).

### B13. Additions to the main docs

Applied in this docs PR, with the owner's yes for Phase 6 (6 December 2026):

- `docs/ARCHITECTURE.md`: §1.1 (a row: the website stays a single-page app, with a small Worker script only for `/blog`, the sitemap and RSS), §2 (the real pages list gains `/blog`, `/blog/{slug}`, `/blog/author/{slug}`, `/sitemap.xml` and `/blog/rss.xml`; a Phase 6 line; the public functions the website shares), §5.3 (access rows for the four tables, the views, the bucket, the functions; the `anon` grants sentence), §7 (staff functions row; personal data note pointing to §B9 here), §8 (the `blog-images` bucket row, its backup note and the restore line), §11 (the website Worker no longer assets only; §11.1 configuration row for the Worker variables, the `check:auth` list, the smoke check, the uptime checks and the failure row, the blog switch after launch step 9; §11.2 no fixed cost; §11.4 step 1 pointing here), §12 (the Phase 6 tests), §13 (stage 12) and §14 (the decisions pointer).
- `docs/DESIGN.md`: §4 footer: Blog to `/blog` on the website and `https://foodsfromcharis.com/blog` on the portal, behind the blog switches; the blog address is settled; DESIGN §9 a Pending row for the Phase 6 styles.
- `CLAUDE.md`: Read first gains Part B (Blog); the website description and the admin routes gain the blog; the hosting line notes the website Worker's script.
- `docs/mockups/overview/Footer.dc.html`: the Blog link address.

### Local usability and blog fixes (9 and 10 December 2026)

These notes cover every area changed by PR #78, not only the blog: the supermarket queue (Part S), the portal and the core website pages. Owner answers of 10 December 2026: fully paid orders leave the new-version queue unless their LPO changed; whole blog covers on cream; Orders after Queues in the admin bar; only the watermarked About picture replaced, the Home slideshow keeps its original photos; one shared marks reader (D1 superseded, §B12); Work with Charis ending for business posts.

- The website loads compressed WebP copies of its static photographs. Product cards, legacy headings and paragraphs stay still. Reduced-motion styles turn off transitions and animations across the website. The carousel also stops when the device changes to reduced motion.
- The website phone menu closes on Escape and outside pointer input. Escape returns focus to its toggle. Newer page heroes start below the header. Legacy page content has one main region and real headings.
- The admin blog list selects only its displayed and searched fields, excluding `body`. The editor still loads the full post. App-local paging, notices, picture upload controls and avatar rendering are shared. The admin preview and public blog use one pure marks reader in `packages/blog/marks.ts`. The website source imports nothing from `packages/shared` or the apps.
- Migration `20261209000100_blog_validation.sql` trims surrounding whitespace in blog fields, rejects NULL or whitespace-only required live fields, and validates the existing rows. Deployment must stop if existing live or taken-down records violate the constraint; repair those records through the normal editor before applying it. It does not invent summaries or take posts down.
- Body validation reuses the picture-free text and combines repeated link and picture scans, preserving refusal order. Draft edits keep their slug when the title is unchanged and do not acquire the global post-slug lock. Creation and title changes still acquire it. Per-post and author locks stay in place.
- The Worker cancels non-200 database response bodies before returning its existing error result.
- Fully paid supermarket orders leave the new-version queue unless their LPO number changed (owner, 10 December 2026; migration `20261210000100_paid_orders_leave_queue.sql` adds `in_queue` to `admin_sm_stale_copies`, and the queue count and list read only those rows). The order page still offers an updated copy, so a paid order's copy can be updated when it is needed. The tile shows the count and the reason only, with no oldest age and no 24-hour highlight (owner, 10 December 2026). Download and reissue rules are unchanged (§S11). Release window: the migration is applied before the admin app, so until the new admin is deployed (or after an admin-only rollback) the old admin's list still shows fully paid orders that the tile no longer counts; this is cosmetic and ends when the new admin is live.
- Business blog posts end with Work with Charis and links to the two business pages (owner, 10 December 2026). The phone portal shows Cart and its count outside the menu, and successful additions offer View cart.

---

## Part H: Help in the admin and the portal

Covers the Help box on every signed-in admin and portal page, the admin's Help answers section (answers and questions for the team) and the reply email. Built as Phase 7. Requirements: PRD Part H (FR-70 to FR-74). Design: DESIGN Part H.

**Status:** Draft v1, 13 December 2026, from the owner's request and answers of 13 December 2026 (PRD §H11).

### H1. How the parts connect

- **The Help box** is one component in `packages/shared` (both apps need it, core §3), given the app's audience, its link list (§H6.2) and its look. When first opened it calls `help_answers()`, which returns only the answers for the caller's audience. Matching runs in the browser (§H6.1).
- **Questions for the team** are sent with `ask_help`, read back with `my_help_questions()` and marked seen with `seen_help_replies()`.
- **Staff** keep answers and reply in a new admin section, **Help answers** (`/help-answers`, `/help-answers/new`, `/help-answers/:id`, `/help-answers/questions`), through `save_help_answer`, `reply_help_question` and `close_help_question`.
- **The reply email** is one new notification template, `help_reply`, queued by `reply_help_question` in the same transaction and sent by the existing `send-notifications` (core §9).
- No AI service, no new library, no background job. New: two tables, two history tables, eight functions and private helpers, two views and one email template.

```mermaid
flowchart LR
  S(["Staff"]) --> A["apps/admin: Help box and Help section"]
  D(["Distributor"]) --> P["apps/portal: Help box"]
  A -- "help_answers(), ask_help, my_help_questions, seen_help_replies" --> DB[("Supabase")]
  P -- "same four" --> DB
  A -- "save_help_answer, reply_help_question, close_help_question, admin_help_questions()" --> DB
  DB -- "notification_jobs: help_reply" --> F["send-notifications"] --> R["Resend"]
```

### H2. What changes where

| Place | Change | PR |
|---|---|---|
| `supabase/migrations/20261213000200_help.sql` | tables, RLS, functions, views, grants, the `help_reply` template, the starting answers (PRD §H8) | 1 |
| `private.job_still_true` and the `notification_jobs` checks | the `help` branch and the about and template checks (§H7); `send-notifications` needs no change, because the text is in the payload | 1 |
| Core §5.3, §6.1, §7 function table, §9, §11.1, §12, §13, §14 | done in this docs change: Phase 7 rows and pointers to this part (§H10) | docs |
| Core §7 Removing personal data | the Phase 7 step (§H3.5), done in this docs change | docs |
| `supabase/tests/help.test.sql`, `safety_rules.test.sql` and the grant lists in §F4's tests | access, limits, text rules, deletion, email job; the allow-lists gain the new functions | 1 |
| `packages/shared/lib/help/` | `match.ts` (a copy of the website's staff-answer matching, §H6.1; the website keeps its own, because it imports nothing from `packages/shared`; one shared file, as `packages/blog/marks.ts`, would need the owner's yes), `api.ts` (Zod-checked calls), the `HelpBox` component and its CSS | 2 |
| `apps/admin/src/helpAnswers/` | answers list, add and edit with preview, history, questions for the team with reply and close; menu item Help answers after Website answers; admin home tile "Questions for the team" | 2 |
| `apps/admin/src/layout`, `apps/portal/src/layout` | the Ask Charis button on every signed-in page | 2 |
| `tests/e2e/admin/help.spec.ts`, `tests/e2e/portal/help.spec.ts`, `tests/shared/help-match.test.ts` | PRD §H10 | 2 |

### H3. Data

#### H3.1 `help_answers`

| Column | Type | Rule |
|---|---|---|
| `id` | uuid, primary key | chosen by the client on create (a repeated create is the same answer); the starting answers use fixed ids |
| `audience` | text | `staff` or `distributors` |
| `question` | text | 3 to 120 characters; unique per audience on `private.answer_key(question)` (Phase 4's helper) |
| `other_ways` | text[] | at most 10, each 2 to 80 characters |
| `answer` | text | 1 to 1,000 characters after trimming, not blank; §H3.4 |
| `link` | text, null | one key from §H6.2 for the answer's audience (`wrong_audience` otherwise) |
| `suggested_order` | smallint, null | 1 to 6; unique per audience among answers that are on (partial unique index) |
| `active` | boolean | on or off |
| `version`, `created_at`, `updated_at`, `created_by`, `updated_by` | | as `website_answers` |

`help_answer_events` is the append-only history (`created`, `edited`, `switched_on`, `switched_off`, with before and after), protected like `website_answer_events`.

#### H3.2 `help_questions`

| Column | Type | Rule |
|---|---|---|
| `id` | uuid, primary key | chosen by the client, so a repeated send is the same question |
| `asker_kind` | text | `admin` or `distributor`, set by `ask_help` from the caller |
| `asker_id` | uuid | the caller's `auth.uid()`; no foreign key, as actor ids (§7) |
| `text` | text | 3 to 300 characters after trimming |
| `text_key` | text | `private.answer_key(text)`; unique per asker among waiting questions (a partial unique index), so the same text twice while waiting is kept once |
| `status` | text | `waiting`, `answered`, `closed` |
| `reply` | text, null | 1 to 1,000 characters, §H3.4; set only with `answered` |
| `replied_by`, `replied_at` | uuid, timestamptz, null | the latest reply or close |
| `reply_seen_at` | timestamptz, null | set by `seen_help_replies()`; cleared by a new reply |
| `version`, `created_at` | | |

`help_question_events` keeps every reply and close (`replied`, `closed`, with the text and who). It is deleted with its question.

**Deletion (PRD FR-73):** answered and closed questions, with their events, are deleted when `replied_at <= private.clock_now() - interval '180 days'`, by `admin_help_questions()` when staff open the list (and when the admin home's Questions for the team tile calls it, which it does on load and every 60 seconds while staff are on the home page, so the deletion also runs then) and by `ask_help` (each deletes old rows first, reading the time once from `private.clock_now()`), as Phase 4 deletes old unanswered questions. There is no scheduled job.

#### H3.3 Limits

At most 5 `waiting` questions per asker (`too_many_waiting`), counted under a transaction advisory lock on `'help_ask:' || asker_id`, after the repeat checks in §H5.

#### H3.4 Text rules

`private.help_text_ok(text, kind)` reuses Phase 4's helpers. For `answer` it is run on the main question, each other way and the answer, and refuses the price forms of §F3.1 (`no_prices`) and 8 or more digits in a row (`no_long_numbers`). For `reply` it refuses the price forms and 8 or more digits in a row; for `question`, 8 or more digits in a row and an email address (`no_email`), with Phase 4's digit and email tests. When `save_help_answer` is given `from_question_id` for a distributor's question, it also refuses a main question, other way or answer containing that distributor's business name (when it is at least 4 characters) or reference, compared ignoring case and runs of spaces (`names_asker`), and the new answer is saved off.

#### H3.5 Removing personal data

Core §7 gains a Phase 7 step: delete the questions the person asked (`help_questions`, with their replies) and those questions' `help_question_events`. Replies a removed staff member wrote to other people stay, with `replied_by` kept as an actor id with no foreign key (as §7), and the replier's name shown as "Charis team". Clear their details from any Help answer and its `help_answer_events.changes` with the same removal setting as Phase 4.

### H4. Access

- **Signed out** gets nothing.
- **Every signed-in caller** (a pending or approved distributor with a live session, or an admin with `aal2`; declined, closed and no-profile users are refused, and the portal shows them no Ask Charis button) may execute `help_answers()`, `ask_help`, `my_help_questions()` and `seen_help_replies()`. Each is `security definer`, fixed `search_path = ''`, checks the session (core §5.2) and works out the audience from the caller: `is_admin()` gives `staff`, a distributor row that is pending or approved gives `distributors`, anything else is refused (`not_allowed`). The audience is never taken from the browser.
- `help_answers()` returns only answers that are on, for the caller's audience: `id`, `question`, `other_ways`, `answer`, `link`, `suggested_order`. No history, no author. For a pending distributor it returns `link` as null when the link is `orders`, `supermarkets` or `payouts` (pages for approved distributors only).
- `my_help_questions()` returns only the caller's own rows. For a distributor, `replied_by` is returned as "Charis team"; staff see the staff member's name.
- **Admins** read answers through `admin_help_answers` and `admin_help_answer_events` (`security_invoker`, `where is_admin()`, as Phase 4), and questions only through `admin_help_questions()` (a function, because it deletes old rows first). It returns each question with the asker's name: the staff member's name, or the distributor's business name, reference and id.
- **Grants, as Phase 4:** `select` on `help_answers`, `help_answer_events` and the two admin views is granted to `authenticated`, with an `admin_read` RLS policy using `is_admin()`, so a distributor gets zero rows from them (tested in pgTAP). `help_questions` and `help_question_events` get no grant at all; they are read only through `admin_help_questions()` and `my_help_questions()`.
- §5.3's access table, the pgTAP grant lists and `safety_rules.test.sql`'s allow-list gain the new functions and views.

### H5. Functions

Same rules as §7 and §F5: one transaction, locks first, caller checked after the locks, `expected_version` checked, history written, only what the caller may read returned. Replies as Phase 2 (`done`, `stale`, `invalid_fields` with a detail).

| Function | Caller | Does |
|---|---|---|
| `help_answers()` | signed in | §H4 |
| `ask_help(id, text)` | signed in | In this order: checks the text (§H3.4); takes the asker lock (§H3.3); deletes old rows (§H3.2); if a row with this `id` exists, returns `done` when it is the caller's with the same text, otherwise `invalid` (`{"id": "taken"}`); returns the caller's waiting question with the same `text_key` if there is one; refuses a 6th waiting question; inserts |
| `my_help_questions()` | signed in | the caller's questions, newest first, with `unseen` true when answered and `reply_seen_at` is null; answered or closed questions past their 180 days are left out even before they are deleted |
| `seen_help_replies(shown)` | signed in | `shown` is the list of `{id, replied_at}` the screen showed; sets `reply_seen_at` only on the caller's answered questions whose `replied_at` still equals the one shown, so a reply that arrived after the list was read stays unseen |
| `save_help_answer(id, fields, expected_version, from_question_id)` | admin | creates or updates, as `save_website_answer`; checks §H3.1 and §H3.4; `from_question_id` (optional) is recorded in the `created` event as where the answer came from and changes nothing on the question; locks `'help_answer:' || id`, the question key per audience, and `'help_suggested:' || audience` when suggested |
| `admin_help_questions()` | admin | deletes old rows, then returns `{waiting, oldest_waiting_at, rows}`: the waiting count and oldest for the admin home tile (DESIGN §H5.4), and every question (waiting first, oldest first) |
| `reply_help_question(id, reply, expected_version)` | admin | on a waiting, answered or closed question (a reply to a closed question is how staff undo a mistaken close) sets `answered`, the reply, `replied_by`, `replied_at`, clears `reply_seen_at`, writes the event; for a distributor asker, queues `help_reply` (§H7) |
| `close_help_question(id, expected_version)` | admin | sets `closed` on a waiting question (an answered one is refused, `answered`; a closed one, `closed`) and writes the event |

### H6. Box details

#### H6.1 Matching

The same as Ask Charis's staff answers (§F6.1 step 4, without the shop search and price steps): `match.ts` in `packages/shared/lib/help/` is a copy of the website's scoring, kept in step by one Vitest table run against both copies' shared examples. Typed text is cut to 300 characters. Worked examples, with the starting answers (PRD §H8), that PR 2's table must hold:

| Audience | Typed | Result |
|---|---|---|
| Staff | "How do I make a shop a branch of a head office?" | Staff 2 (exact) |
| Staff | "make shop branch of head office" | Staff 2 |
| Staff | "what is net due" | Staff 12 |
| Distributors | "when will my order come" | Distributors 3 |
| Staff | "how to stop a shop from buying" | Staff 4, not Staff 1 (a near miss, not exact) |
| Staff | "HOW DO I MAKE A SHOP A BRANCH OF A HEAD OFFICE" | Staff 2 (case and punctuation ignored) |
| Staff | "payment" | "Did you mean:" with at most 3, including Staff 8 |
| Staff | "zxqv blorp" | no match |
| Distributors | "what is net due" | Distributors 7 (the portal never sees Staff answers; that is a pgTAP check, not a matching one) |

The starting answers' full text, other ways, links and order are in PRD §H8 for the owner to approve. As Part F, the Vitest table runs on a fixture of them, and `test:auth` compares the fixture field by field with the database, so the table always uses the seeded text. It also checks every main question and other way reaches its own answer, scores exactly at the 0.6, 0.4 and 0.15 lines, the one-word-phrase rule, a pressed pill showing its answer by id, and the 300-character limit. The same example list runs against both copies of `match.ts` (the website's and the shared one), so they cannot drift on these. An answer that is off is never loaded, so it can never match.

#### H6.2 Links

| Audience | Key | Label | Path |
|---|---|---|---|
| staff | `outlets` | Open Outlets | `/outlets` |
| staff | `supermarkets` | Open Supermarkets | `/supermarkets/accounts` |
| staff | `supermarket_orders` | Open supermarket orders | `/supermarkets/orders` |
| staff | `owed` | Open Who owes us | `/supermarkets/owed` |
| staff | `payouts` | Open payouts | `/supermarkets/payouts` |
| staff | `orders` | Open Orders | `/orders` |
| staff | `applications` | Open Applications | `/applications` |
| staff | `distributors` | Open Distributors | `/distributors` |
| staff | `website_answers` | Open Website answers | `/website-answers` |
| staff | `blog` | Open Blog | `/blog` |
| staff | `records` | Open Business records | `/records` |
| staff | `settings` | Open Settings | `/settings` |
| staff | `help_answers` | Open Help answers | `/help-answers/questions` |
| distributors | `products` | Open Products | `/products` |
| distributors | `orders` | Open Orders | `/orders` |
| distributors | `supermarkets` | Open My supermarkets | `/supermarkets` |
| distributors | `payouts` | Open Payouts | `/supermarkets/payouts` |
| distributors | `profile` | Open Profile | `/profile` |

The database keeps the keys (`private.help_links()`); the app maps them to paths.

#### H6.3 Loading

Answers load when the box is first opened and reload when the copy is over 5 minutes old and the box is opened or a question is sent (PRD AC-72.2). The conversation is kept in session storage under `help:{user id}`; every `help:` key is removed on sign-out, and any `help:` key for another user id is removed when someone signs in; the loaded answers are held in memory per user id and dropped on sign-out (PRD AC-70.7). If session storage is blocked, the conversation is kept in memory only. The dot check (PRD AC-70.8) runs on page change, tab focus and box open, at most once a minute. Other loading rules follow Ask Charis (§F6.3, PRD AC-70.9). The stored conversation keeps the typed text and each answer's id, never the answer's text: on render the answer is read from the current copy, and one switched off since shows "That answer isn't available any more." `match.ts`'s copy cuts typed text at 300, not the website's 200. `my_help_questions()` is called once after sign-in and on each page change at most once a minute, for the dot, and when Your questions is opened.

### H7. Reply email

A new `notification_jobs` template, `help_reply`, about `help`, audience `distributor`, with `source_id` the question id. The migration widens both `notification_jobs_template_check` and `notification_jobs_about_check`, as Phase 3 did for `branch_linked` (20261206002000), so the insert cannot fail and roll back the reply. Payload: the subject and text of PRD FR-74, `app: portal`, `path: /`; it carries no question or reply text.

`private.job_still_true` gains a `help` branch after the existing `about` branches and before the `order_id is null` review check (which would otherwise return false for every Help job): the job is still true while that question is still `answered` and the distributor is pending or approved. The existing replace rule (`private.replace_older_emails`, and the "a later job" check in `job_still_true`) is left as it is: Help jobs share about `help` with no order or payout, so a newer unsent Help email replaces an older one, and replies close together send one email (PRD AC-74.1). The email names no question, so nothing is lost. pgTAP covers two quick replies (one sent), a reply after a sent email (another sent) and a declined distributor (skipped).

### H8. Tests

PRD §H10. pgTAP in `help.test.sql`, run on the test world (§12); races in `tests/auth/help_concurrency`, as Phases 2 and 5 do. Playwright headless in CI; locally only the new specs.

### H9. Build order and release

1. **Docs** (this part, PRD Part H, DESIGN Part H, mockups), owner's yes. PR #81 (supermarkets are outlets) merged on 13 December 2026 (044d686); Staff starting answers 1 to 4 and the mockups show its screens.
2. **Database:** migration, pgTAP, email text. Applied to the local stack only with the owner's yes.
3. **Screens:** shared box, admin section, both apps' button, tests.

Each PR is reviewed and merged only when the owner asks. Release follows core §11.1 with the other apps; the owner checks the starting answers before launch.

### H10. Changes to the core sections

Made in this docs change, so the core lists name Phase 7:
- **§5.3:** `help_answers`, `help_answer_events`, `help_questions`, `help_question_events`: distributors get zero rows (select is granted to `authenticated` on the answers tables and views with admin-only RLS; the question tables have no grant, §H4); admins read through `admin_help_answers`, `admin_help_answer_events` and `admin_help_questions()`; everyone signed in reaches their own rows only through the §H4 functions.
- **§6.1:** the four tables (§H3).
- **§7:** the eight functions (§H5) and the Phase 7 personal-data step (§H3.5).
- **§9:** `help_reply` among the distributor emails (§H7).
- **§11.1:** the daily check also opens Questions for the team, and on weeks with no open orders the weekly look does; the email owner replies or passes each question on, and their cover does when they are away. The monthly look in PRD §H11 is noted in the weekly-look log. Before launch the adviser confirms whether the privacy notice (`docs/TERMS.md`) needs "questions you send in Help"; if it changes, the terms version changes as core §5.1 says.
- **§12, §13:** Phase 7 tests (PRD §H10) and stage 13, Phase 7.
- **§14:** Phase 7's decisions are in PRD §H11.

## Part P: Customer prices

Phase 8. Requirements: PRD Part P. Screens: DESIGN Part P and `docs/mockups/prices/` (the design canvas "Phase 8: customer prices"). This part says how it is built. Every core rule applies; in particular prices and totals are worked out in the database, never trusted from the browser, and every price write goes through an admin function that writes its record in the same transaction.

### P1. How the parts connect

- **Base prices** stay where they are: `variant_prices` (wholesale, today's distributor price) and `variant_sm_prices` (supermarket). One new base list, `variant_mm_prices` (middleman), starts as a copy of `variant_prices` (**Decision** P-Q7).
- **Own prices** for one customer live in one new table, `own_prices`. A distributor never reads it; the portal reads its prices through one function per caller (§P4).
- **One function decides every price**, `private.price_used(variant, kind, distributor, account, outlet)`. The portal's price list, `compute_quote` (and so `place_order`), supermarket order lines and distributor shares all call it, so the rule of PRD §P5.1 is written once.
- **Every change is recorded** in `price_changes`, insert-only, written by the same function call that changes the price.
- **One Save per screen** (owner, 31 December 2026): the admin sends every changed price on a screen in one call, `save_prices`, which applies all of them or none.

### P2. Data

| Table | Columns | Notes |
|---|---|---|
| `variant_mm_prices` | `id`, `variant_id` unique, `price_kobo` 1 to 100,000,000,000, `version` | the base middleman list; same shape and RLS as `variant_prices` but no distributor read policy |
| `own_prices` | `id`, `variant_id`, `kind` (`wholesale`, `middleman`, `supermarket`), `distributor_id` null, `sm_account_id` null, `outlet_id` null, `price_kobo` 1 to 100,000,000,000, `version`, `updated_at`, `updated_by` | exactly one owner: `wholesale` and `middleman` have `distributor_id`; `supermarket` has either `sm_account_id` (an account, which for a head office covers its shops) or `outlet_id` (one shop billed to a head office, **Decision** P-Q4). Unique per (variant, kind, owner). Admin read only |
| `price_changes` | `id` bigint identity, `at` (`private.clock_now()`), `by_admin`, `variant_id`, `kind`, `scope` (`base` or `own`), the three owner columns, `old_kobo` null, `new_kobo` null, `reason` null | null `old_kobo`: first price; null `new_kobo` with scope `own`: removed, back to the base price. Insert-only: no update or delete grant to anyone, and a trigger refuses both, so even the service key cannot rewrite it (AC-80.3). Admin read only |
| `product_variants` (added) | `size_amount` numeric, `size_measure` (`ml`, `litre`, `g`, `kg`), `size_container` (`bottle`, `pouch`, `pack`, `box`, `jar`, `sachet`, `tin`, `bag`), `pack_kind` (`unit`, `pack`, `carton`, `box`, `bag`, `crate`) | the picked size and pack (owner, 31 December 2026). `label` stays the size's name and is written from the picked fields by `save_product`; `ordering_unit` and `units_per_ordering_unit` stay and are written from the pack fields, so orders and invoices read them as today. Existing sizes keep their label until staff set their fields |
| `order_items`, `sm_order_lines` (added) | `price_source` (`base` or `own`) null | which price a line came from (AC-80.6); null on lines made before Part P |

The admin's Products list counts customers per product from `own_prices` (a distributor, an account and a shop each count once).

### P3. The price used

`private.price_used(v uuid, k text, d uuid, acct uuid, shop uuid) returns table (price_kobo bigint, source text)`, stable, security definer:

- `wholesale`, `middleman`: the distributor's own price of that kind, else the base list of that kind.
- `supermarket`: the shop's own price (when `shop` is billed to a head office), else the account's own price, else the base supermarket price.
- No row (no own price and no base price) means the size cannot be sold to that customer.

Callers:

- `compute_quote`: each cart line's `unit_price_kobo` is the distributor's wholesale price used; a line with none is `unavailable`. The line carries `price_source`, which `place_order` stores. The quote hash includes the prices, so a price change between quote and order is caught as today (the checkout review says the total changed).
- `sm_add_line` and `create_sm_order`: `sm_unit_price_kobo` is the supermarket price used for the order's shop and account; `dist_unit_price_kobo` is the **middleman** price used for the order's linked distributor (**Decision** P-Q3; before Part P it was the wholesale base). Both are fixed on the line, so later changes never move a share.
- `check_variant` no longer needs a base wholesale price before a size can be available (**Decision** P-Q1): a size is orderable by a distributor only when it has a price used for them, which `compute_quote` and the portal list check per caller.

### P4. Access

| Object | Distributor | Admin | Notes |
|---|---|---|---|
| `own_prices`, `variant_mm_prices`, `price_changes` | none | read | written only by `save_prices` |
| `public.my_prices()` | approved distributor: their wholesale price used for every available size of an active product | none | returns `variant_id`, `price_kobo` only; checks the session (§5.2) and approval; never says whether the price is their own (AC-81.1, AC-81.3) |
| `variant_prices` distributor read | removed in PR 4b (`20261231000600`), released after the PR 4 portal that reads `my_prices()` | read | a distributor must not read base prices (AC-81.3) |
| a customer's Prices tab | none | read | built in the browser from the admin reads of `products`, `product_variants`, the three base lists and `own_prices` (no extra function, PR 3); saved through `save_prices` |

### P5. Functions

All admin functions start with `private.require_admin()` (session checked) and refuse with field errors as the core does.

- **`save_prices(changes jsonb, reason text) returns jsonb`.** `changes` is an array of `{variant_id, kind, scope, distributor_id | sm_account_id | outlet_id, price_kobo | null, expected_version}`. For each: check the kobo range (AC-76.4), the owner and kind match, the version (a stale row refuses the whole call with `stale` and nothing is written), then insert, update or delete the base or own price and write one `price_changes` row. A change to a saved price (base or own, including a removal) needs `reason`, 1 to 300 characters after trimming (**Decision** P-Q9); a first price does not. A missing reason refuses the call with `reason: required` and writes nothing. Returns the new versions.
- **`approve_distributor_with_prices(id, expected_version, customer_message, internal_note, prices jsonb)`**: calls the core approval and `save_prices` in one transaction (AC-77.3); `prices` is `[{variant_id, kind, price_kobo}]` (wholesale or middleman). Own prices set here are first prices, so no reason is needed. An empty list is the core approval.
- **`save_outlet_billing_with_prices(outlet_id, fields, head_account_id, expected_version, confirm_duplicate, prices jsonb)`**: a new function beside `save_outlet_billing` (the live screens keep calling that), for a shop that starts paying its own invoices: its first billing and its own supermarket prices `[{variant_id, price_kobo}]` in one transaction (AC-78.1). A shop added as a branch is refused prices: it pays its head office's prices (AC-78.2).
- **`save_product(product_id uuid, fields jsonb, expected_version int, sizes jsonb, reason text)`**: one call for the product page's one Save (owner, 31 December 2026): product fields, each size's picked size and pack (`size_amount`, `size_measure`, `size_container`; the label is written from them by `private.size_words`), smallest order, On sale, and its three base prices (through `save_prices`, with the page's one reason). A stale product, size or price returns `{result: stale}` and saves nothing. A size ticked On sale without what it needs is saved off sale and the reply names the missing fields in `off_sale` (AC-75.5); the product is shown when any size is on sale (AC-75.6). A size's first middleman price starts equal to its wholesale price when none is given (P-Q7); from PR 2 the middleman list no longer follows the wholesale list (the PR 1 mirror trigger is dropped). Replaces `update_product`, `create_variant`, `update_variant` and `update_price` for the new screens; the old functions stay for now, and `update_price` and `set_sm_price` also write a `price_changes` row with the reason "Changed on the old Prices screen", so nothing goes unrecorded.
- **`admin_price_history`** (a staff-only view, `security_invoker`): the price record with product, size, staff and customer names, for the Price history tab, its CSV (AC-80.5) and each size's "Last changed" line; the screen filters it by product, customer, kind and dates, newest first, Africa/Lagos times.
- **`public.my_prices()`**: §P4.

### P6. Migration of today's data

One migration, safe for the live apps (everything added; nothing removed until PR 4):

1. Create the tables, triggers and RLS.
2. Copy `variant_prices` into `variant_mm_prices`, one row per size (P-Q7), and write one `price_changes` row per copied price with the reason "Started equal to the distributor price (Part P launch)".
3. Fill `pack_kind` from `ordering_unit`. Size fields stay empty; the product page asks for them.

### P7. Build order

Each is a pull request into `main`, tested in CI, released with Actions › Release:

1. **Database:** §P2 to §P6, pgTAP (PRD §P10). Live screens keep working: the old admin still saves through the old functions, which now write the record.
2. **Products section:** the main menu item, Products list, product page with picked size and pack, one Save, customers with their own price, Price history with CSV. Settings › Products and Prices go.
3. **Customer prices:** the Prices tab on distributor and supermarket pages, the shop's own prices under Shops, the price step on approval and on a new supermarket, the one-reason confirmation.
4. **Portal:** reads `my_prices()`; then a migration removes the distributor read of `variant_prices` (a separate release, after the new portal is live).
5. **Supermarket orders:** the order screen shows the price used, "Own price" beside such lines, and the margin from the middleman price used. The new order and change-lines screens read the prices used from `admin_sm_prices_used(account_id, outlet_id)` (staff only), the same `private.sm_line_prices` that `create_sm_order` checks the screen against.

### P8. Tests

pgTAP for every case in PRD §P10 (each price kind with and without own prices, shop over account over base, removed own price, closed and reopened customers, a size with no base price, the record written once per change with its reason, the record refusing update and delete for every role, approval with prices all or nothing, the share from both prices used). Playwright at desktop and 375px for PRD §P10's journeys, plus the one-Save confirmation listing every change.
