# Charis Platform

Ordering system for Charis Foods distributors in Nigeria, and the public website. One repo, three web apps, one Supabase database:
- **Distributor portal** (`apps/portal`) at `distributors.foodsfromcharis.com`, linked from the public website.
- **Staff admin** (`apps/admin`) at `admin.foodsfromcharis.com`, for Charis staff only and not linked from any public page.
- **Public website** (`apps/website`) at `foodsfromcharis.com`: the home, about, contact and product pages, Where To Buy, (Phase 4) For distributors and For supermarkets with Ask Charis, and (Phase 6) the blog at `/blog`, with no sign-in. Ported on 5 December 2026 from `charis-foods/charis-website`, which was archived (read-only) the same day: this is the only website repo, and every website change is made here. Until launch, Vercel keeps serving the old repo's last build at `foodsfromcharis.com`; at launch the domain moves to `apps/website` (ARCHITECTURE §11.4). The whole website builds and is tested locally and in CI from this repo.

## Read first
There is one source of truth for every app and area: one PRD, one ARCHITECTURE, one DESIGN and one mockups folder (owner, 7 December 2026: the phase documents were joined by area).
- `docs/PRD.md`: the requirements. Work one requirement (FR-xx) at a time and check its acceptance criteria.
- `docs/DESIGN.md`: the verified fonts, colours, components and assets from the public website, and every screen's design. Both apps must look like the website. Use these values; don't invent new ones.
- `docs/ARCHITECTURE.md`: how the apps, database, functions and deployment fit together, and the build order. Follow it; if something needs to change, update it in the same change.
- `docs/mockups/`: the agreed screens: `distributor/` for the portal, `admin/` for the admin app, and one folder per area (`where-to-buy/`, `supermarkets/`, `for-pages/`, `business-records/`, `blog/`, `help/`, `prices/`); `docs/mockups/README.md` lists them by app.
- Each document has the core sections first (§1 onwards: the platform, distributor ordering and the staff admin), then one part per area, numbered with its letter (§W5 is section 5 of Part W):
  - Part W, Where To Buy: the website's shop finder and the admin Outlets section.
  - Part S, Supermarkets and distributor earnings: the admin Supermarkets section and the portal's My supermarkets and Payouts.
  - Part F, For distributors, For supermarkets and Ask Charis: the website's For distributors and For supermarkets pages and Ask Charis (a free question box whose answers staff keep in the admin's Website answers section).
  - Part R, Business records: the admin's private ledger of expenses, salaries, loans, machinery, owner money and other income, with monthly profit and cash reports.
  - Part B, Blog: the website's `/blog`, `/blog/{slug}` and `/blog/author/{slug}`, and the admin's Blog section where staff write and publish posts.
  - Part H, Help: the Help box on every signed-in admin and portal page (written answers staff keep, no AI), and the admin's Help answers section where staff keep answers and reply to questions for the team.
  - Part P, Customer prices: the admin's Products section (sizes, packs and three base prices on one page), each customer's own prices, the price record, and the price used in the portal, orders and distributor shares.

## Git
- **Never push to `main`.** Always work on a branch, push the branch and open a pull request into `main`. This holds for every change, however small, including documents.
- Never force-push `main`, and never merge a pull request unless the project owner asks for that one to be merged.
- GitHub does not enforce this, so check the branch with `git branch --show-current` before every commit and push.

## Stack (decided; this overrides PRD sections 14.3 and 14.4)
- **React + Vite + TypeScript**, using react-router-dom and react-icons (same as the website).
- **Supabase**: Postgres, Auth, Storage and Edge Functions. There's no separate backend server.
- **Plain CSS with the CSS variables from `docs/DESIGN.md`**. No Tailwind or default UI-library styling. If a ready-made component is used, restyle it to match DESIGN.md.
- **npm workspaces:** `apps/portal`, `apps/admin`, `apps/website`, `packages/shared`.
- **Hosting (at launch): Cloudflare.** Each app is a Cloudflare Worker serving static assets (`wrangler.jsonc` in each app, `assets.directory: "./dist"`, `not_found_handling: "single-page-application"`), deployed by Workers Builds from GitHub. The website's Worker also runs one small script for `/blog`, `/blog/*` and `/sitemap.xml` that writes share tags, the sitemap and RSS (Phase 6, owner-approved, `docs/ARCHITECTURE.md` §B7). The domain's DNS is on Cloudflare. `admin.foodsfromcharis.com` is behind Cloudflare Access; the portal is not.
- **Email:** Resend, called from Supabase Edge Functions (also set as Supabase Auth SMTP).
- **Tests:** pgTAP for database rules, Playwright for distributor and admin journeys (including a 375px mobile viewport), Vitest for small helpers.
- **Local first.** Build and test everything on the local Supabase stack (`supabase start`) with the apps on localhost. Nothing is deployed until the full journey passes locally, except the hosted proof in ARCHITECTURE §13. Launch steps are in `docs/ARCHITECTURE.md` §11.1.
- **No extra machinery.** Don't add libraries, services, background jobs or infrastructure that `docs/ARCHITECTURE.md` doesn't list. §1.1 there lists what was deliberately left out; ask before adding any of it.

## Structure
- `apps/portal/`: distributor routes (`/`, `/products`, `/cart`, `/orders`, `/orders/:id`, `/orders/:id/invoice`, `/orders/:id/pay`, `/profile`, `/register`, `/sign-in`, `/complete-profile`, `/reset-password`, `/update-password`, `/terms`, and Phase 3's `/supermarkets` and `/supermarkets/payouts`). Header and Footer match the website (DESIGN.md section 4); links to public pages go to pages that exist there (ARCHITECTURE §2).
- `apps/admin/`: staff routes (`/`, `/applications`, `/orders`, `/orders/:id` and its review, reconcile, schedule and complete screens, `/distributors`, `/outlets/*`, `/supermarkets/*` (Phase 3: orders, accounts, Who owes us, payouts), `/notifications`, `/settings/*`, Phase 4's `/website-answers/*`, Phase 5's `/records/*` (Business records), and Phase 6's `/blog/*` (Blog), and Phase 7's `/help-answers/*` (Help answers)). Staff layout from the admin mockups: yellow "CHARIS STAFF AREA" strip, brown bar, grey work surface. There is one staff role, **admin**. Admins sign in with email and password (no Google) plus a second factor (ARCHITECTURE §5.4); other accounts are turned away.
- `packages/shared/`: only what both apps need: CSS tokens and base styles, shared components, Supabase client factory, typed RPC wrappers, generated database types, money/date/status helpers, and the on-screen invoice view.
- `packages/blog/`: one file, `marks.ts`, the pure blog marks reader with no imports of its own. The admin preview and the website re-export it, so both read posts the same way (owner, 10 December 2026, ARCHITECTURE §B12 D1). It is not a workspace and holds nothing else.
- **Apps never import from each other.** The portal build must contain no admin code, and the website's `src` imports nothing from `packages/shared`.
- `supabase/`: ONE database for all the apps. `migrations/` holds all schema, RLS policies and database functions as SQL migrations. Never change the database by hand, except through the owner-only functions and hand steps listed in ARCHITECTURE §7. Migrations must stay compatible with the apps currently live, because the apps deploy separately from the database.
- `brand/`: logo and icons copied from the website. Move them into `packages/shared/assets` and each app's `public/` when scaffolding.

## Security and business rules (non-negotiable)
- **RLS is on for every table.** A distributor can read only their own profile, orders, invoices, payment submissions and receipt files, and (Phase 3) their own supermarket shares, linked branches, payouts and payout account. Write the RLS policies in the same migration as each table.
- **Orders, invoices, payments and delivery records are never written directly from the browser.** Every state change goes through a Postgres function called with `supabase.rpc`, for example `place_order`, `submit_payment`, `flag_payment`, `record_payment`, `schedule_delivery`, `complete_order`. Each function:
  - checks the caller's role and that they own the record
  - checks the status change is valid (PRD section 7 as extended by ARCHITECTURE 6.2)
  - calculates totals itself, never trusting values sent by the browser
  - is safe to repeat: `place_order` and `submit_payment` take an idempotency key; the others send the order version the screen showed, so a repeat or stale screen is refused (ARCHITECTURE §7.2)
  - writes an audit event in the same transaction.
- Accepting a payment (`record_payment`, or `go_ahead_short`) saves the credits, the confirmation timestamp (`private.clock_now()`, ARCHITECTURE §7), the lead time in force, the audit event and the notification job **in one transaction**. The delivery clock starts only at that timestamp.
- Keep **reported** payment (from the receipt) and **confirmed** payment (from the bank check) in separate tables and columns.
- Invoices snapshot prices, quantities, buyer details and bank instructions at checkout. Later changes never rewrite them.
- Receipts and invoice PDFs go in **private** Storage buckets with no browser read policy. They are opened only through `get-receipt` and `invoice-pdf`, which check permission on every request. Phase 5 business-records files go in the private `records` bucket and are opened only through `get-record-file`, which checks permission on every request. No signed links.
- **The bank account is locked in the database** (ARCHITECTURE §5.5). No app, admin, migration or service key can change or read the lock. An account is shown, and an invoice issued, only when the admin setting equals it. Account details never go in emails, except that a Phase 3 payout email shows the last four digits of the account paid (Decision, 4 Dec 2026).
- **A distributor pays only from an issued invoice whose PDF is ready.** Revised invoices are issued by hand.
- **Prices are hidden until approval.** Closed accounts cannot sign in or read anything.
- **RLS limits rows, not columns.** Staff-only data never sits on a row a distributor can read. Every view follows ARCHITECTURE §5.3.
- Every helper and function checks that the token's session still exists (ARCHITECTURE §5.2). A token alone is never enough.
- Roles and account statuses are stored in the database and checked in RLS and functions. Hiding buttons is not security.
- The **service role key is never used in frontend code**. Only `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_GOOGLE_ENABLED` go in either app. `.env.local` holds the local values and is git-ignored; production values are kept in Cloudflare and Supabase, never in a file here. `.env.local.example` and `.env.production.example` list variable names only.
- Test data lives only in the local Supabase stack, or in that throwaway hosted proof. Production is a separate Supabase project; never point local work or tests at it.

## UI rules
- Nunito everywhere. Use the colours, radii and shadows only through the CSS variables in DESIGN.md.
- Use real `<button>` and `<a>` elements, a visible label on every field, visible focus, and errors shown beside the field.
- Statuses use text plus colour, and "Payment under review" must look clearly different from "Payment confirmed".
- Mobile first. Checkout and receipt upload must work at 375px wide, with no horizontal scrolling.
- Money is always NGN and formatted with `Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' })`. Dates use Nigerian time (`Africa/Lagos`).
- **No long dashes.** No em dash (—) or en dash (–) anywhere in text a person sees or receives (screens, emails, PDFs, page titles, and shop or other data shown on the site), now or in any later change. A hyphen inside a name, such as "Port Harcourt-Aba Expressway", is fine. The rule is for text we write: code, emails, PDFs and data loaded by seeds or migrations. Text staff type into the admin is shown as they typed it, and internal docs in `docs/` are not covered (owner, 5 December 2026). Use a colon, comma, full stop, brackets or the word "to" instead, never a plain hyphen as a pause; for an empty value write a word such as "None" or "Not yet". `tests/shared/no_long_dashes.test.ts` fails on any long dash in `apps/*/src`, `apps/*/public`, `apps/*/index.html`, `packages/shared`, `supabase/functions`, `supabase/seed.sql` and every migration from `20261205000500` on (earlier migrations are already applied and cannot change; that one removed the last dash from shop data) (owner, 5 December 2026).

## Business decisions
Every decision is in `docs/ARCHITECTURE.md` §14. Facts only Charis can supply (prices, minimums, charges, covered places, legal and bank details, final terms) are never invented: leave them as settings or a clearly marked TODO. Lead time is calendar days. There is no VAT, tax or discount in this release; don't add fields or lines for them, except the agreed adjustment on an invoice version (ARCHITECTURE §7.4).
