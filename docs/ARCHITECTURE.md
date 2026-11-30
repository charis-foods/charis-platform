# Charis Platform — Architecture

**Status:** Draft v14, 30 November 2026 (v8 to v14: the project owner's decisions of 30 November, §14; v5 to v14: fixes from architecture reviews; v2: admin split into its own app; v3: Cloudflare for DNS and hosting; v4: build and test everything locally first, and cut features the first release doesn't need — see §1.1)
**Repo:** `charis-foods/charis-platform`
**Read with:** `docs/PRD.md` (what), `docs/DESIGN.md` (how it looks), `CLAUDE.md` (rules for building), `docs/mockups/` (agreed screens)

The Charis platform is two web apps on one database:

| App | Address | Who uses it | Mockups |
|---|---|---|---|
| **Distributor portal** (`apps/portal`) | `distributors.foodsfromcharis.com` | Distributors and applicants | `docs/mockups/distributor/` |
| **Staff admin** (`apps/admin`) | `admin.foodsfromcharis.com` | Charis staff (admins) | `docs/mockups/admin/` |

Both are built from this repo, share the Charis styles and the Supabase database, and deploy separately.

This document describes how the platform is put together: the parts, where each business rule is enforced, the database, and how it is deployed. Where it adds to the PRD it is marked **Decision** (§14). Facts only Charis can supply are settings, never hard-coded.

---

## 1. Principles

1. **The browser is untrusted.** It renders screens and calls functions. It never calculates a payable total, never changes an order's status by writing to a table, and never sees the service-role key.
2. **The database is the backend.** Business rules live in Postgres: row-level security (RLS) for who can read what, and `SECURITY DEFINER` functions for every state change. There is no separate API server.
3. **One transaction per business event.** Each state change writes the record, the audit event and any notification job together, or nothing at all.
4. **History is append-only.** Payment submissions, reviews, confirmations, delivery dates and settings changes add rows. A correction adds a row and marks the old one superseded or void; it never rewrites or deletes it.
5. **Snapshots, not references, on invoices.** An issued invoice copies prices, buyer details, seller details and bank instructions. A new account means a new version, never a changed one (§5.5).
6. **Email is best-effort; the dashboard is the source of truth.** Emails come from a saved job list, so a failed email never loses or reverses an event.
7. **Local first.** Everything is built and tested on one computer (both apps, the database, sign-in, storage and email capture) before anything is deployed. Cloudflare and the production database are launch steps (§11).
8. **Build what the PRD needs, no more.** Each part below exists because an acceptance criterion needs it. Anything else waits until real use shows it's needed (§1.1).

### 1.1 Deliberately left out of the first release

The items below were considered and cut or simplified. Each can be added later without reworking what's built.

| Left out | What we do instead | Add it when |
|---|---|---|
| A background job runner with automatic email retries | Saving an email job triggers the sending function straight away (a Supabase database webhook). Failed, stuck and uncertain emails are listed in the admin site with a Resend button (§9), which covers NOT-02/03 | Failed emails become common |
| A separate discrepancy system | One status, *Payment needs attention*, with a reason category (no credit found, wrong receipt, short, over, combined, duplicate, cancelled order) and a message to the distributor. It already blocks scheduling (AC-07.4). Staff can reopen the review (§6.2) | Charis wants the app to allocate money itself |
| Live-updating admin queues | Queues refresh when the page is focused and every 60 seconds | Staff ask for it |
| Idempotency keys on every action | Keys for `place_order` and `submit_payment`. Other order actions send the version shown, so a repeat or a stale screen is refused (§7.2) | — |
| A cloud staging database | The local Supabase stack is the test environment. One cloud project (production) at launch | Real users exist and changes need a rehearsal |
| CI pipeline and preview deploys | Tests run locally before each merge | After the first deploy |
| Automated screenshot comparison and a bundle-check script | Charis reviews screens against the mockups (DES-10). A one-line lint rule stops the apps importing each other | — |
| Nightly clean-up of unused receipt uploads | They stay in the private bucket | Storage use grows |
| Working-days calendar | Calendar days (§14) | Charis asks for it |
| VAT, discounts, invoice expiry, stock reservation | Not in this release (§14) | Charis decides |
| Split staff roles and an invite feature | One admin role; the lead developer adds people (§5.4) | The team grows |
| A secret key for the bank account lock | Only the database owner can change it (§5.5) | — |
| Reports page | Queue counts and the DASH-06 totals on the admin home page | Charis asks for more figures |

What stays, because the PRD depends on it: database-enforced permissions, every state change in one checked and audited transaction, invoice snapshots, reported vs confirmed payment kept apart, the delivery clock starting at confirmation, the separate admin site, the admin second factor, and permission checks on every receipt and invoice download.

---

## 2. System context

```mermaid
flowchart LR
  subgraph Public["Public website (separate release, unchanged by the portal)"]
    WEB["foodsfromcharis.com<br/>React (CRA) · charis-website repo"]
  end

  subgraph Platform["charis-platform repo"]
    PORTAL["Distributor portal<br/>distributors.foodsfromcharis.com<br/>React + Vite + TS static app"]
    ADMIN["Staff admin<br/>admin.foodsfromcharis.com<br/>React + Vite + TS static app"]
  end

  ACCESS["Cloudflare Access<br/>staff identity gate"]

  subgraph SB["Supabase (one project per environment)"]
    AUTH["Auth<br/>email+password · Google"]
    DB["Postgres<br/>tables · RLS · RPC functions"]
    ST["Storage<br/>receipts and invoices (private) · product images (public)"]
    EF["Edge Functions<br/>send-notifications · invoice-pdf · get-receipt · change-login-email"]
    HOOK["Database webhook<br/>on new email job or invoice"]
  end

  RESEND["Resend<br/>transactional email + Auth SMTP"]
  GOOGLE["Google OAuth"]

  DIST(["Distributor<br/>phone / desktop"]) --> PORTAL
  STAFF(["Charis staff"]) --> ACCESS --> ADMIN
  WEB -- "Become a distributor / Sign in links" --> PORTAL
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
- The **public website** stays as it is apart from two links, in both its desktop and mobile navigation: "Become a distributor" to `https://distributors.foodsfromcharis.com/register` and "Distributor sign in" to `https://distributors.foodsfromcharis.com/sign-in`. It never links to the admin site. Its real pages are `/`, `/about`, `/where`, `/contact` and `/product/{syrup,grain,meal,oats,date}`; the portal links only to these and to the blog and social addresses the site itself uses.
- The **portal** reproduces the website's header and footer (DESIGN.md §4) and links back to public pages.
- The **admin site** is not linked from anywhere public. Staff bookmark it. Emails to staff (for example "Payment submitted") link to `https://admin.foodsfromcharis.com/orders/:id`; emails to distributors link to the portal.
- The portal and admin share code through `packages/shared` and share one Supabase project per environment. Neither shares code with the public website; they share brand assets only.

**Why admin is a separate app (Decision).** The data is protected by the database whichever site a request comes from (§5), so the split is not what keeps distributors out of staff actions. It adds:
- **Separate sign-in sessions.** Browsers keep storage per site, so a staff session never mixes with a distributor session.
- **A second lock on the site.** The admin site sits behind Cloudflare Access. It does not protect the database or sign-in service; those have their own checks (§5.4).
- **No staff code in distributor browsers.** The portal bundle contains no admin screens at all.
- **Clear separation** for staff and distributors, matching the mockups.

**DNS and hosting (Decision): Cloudflare.** The DNS for `foodsfromcharis.com` moves from Squarespace to Cloudflare (the domain stays registered with Squarespace; only the nameservers change). Both apps are hosted on Cloudflare, and each app's address is attached as a Custom Domain in Cloudflare, which creates the DNS record automatically. Moving DNS to Cloudflare is what makes Cloudflare Access possible on `admin.foodsfromcharis.com`, because Access only protects addresses that go through Cloudflare. See §11.3 for the DNS move. The public website also moves from Vercel to Cloudflare (§11.4) as a separate release, so a portal launch cannot affect it. Access needs the DNS move, not the website move. Vercel's free plan doesn't allow business use, so this also removes the need for a paid Vercel plan.

---

## 3. Repository layout

One repo, npm workspaces, two apps and one shared package:

```
charis-platform/
├── CLAUDE.md
├── docs/
│   ├── PRD.md · DESIGN.md · ARCHITECTURE.md
│   └── mockups/                      # design snapshot, not app code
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
│   │       └── routes.tsx
│   └── admin/                        # → admin.foodsfromcharis.com
│       ├── index.html · vite.config.ts · wrangler.jsonc
│       └── src/
│           ├── main.tsx
│           ├── layout/               # staff strip + brown bar + side nav, grey surface
│           ├── auth/                 # staff sign-in, "not staff" screen
│           ├── queues/               # dashboard queue counts and lists
│           ├── applications/         # approve, decline
│           ├── orders/               # search, order detail, timeline
│           ├── payments/             # review, confirm, flag as needing attention
│           ├── delivery/             # schedule, reschedule, complete
│           ├── notifications/        # dashboard alerts, failed emails, resend
│           ├── settings/             # products, prices, zones, bank, lead time, admins
│           └── routes.tsx
├── supabase/                         # ONE database for both apps
│   ├── config.toml
│   ├── migrations/                   # all schema, RLS, functions, storage policies
│   ├── seed.sql                      # test products, test staff — local/test only
│   ├── functions/                    # Deno: send-notifications, invoice-pdf, get-receipt, change-login-email; exact imports, deno.lock
│   └── tests/                        # pgTAP tests for RLS and RPCs
├── tests/e2e/
│   ├── portal/                       # distributor journeys, 375px and desktop
│   ├── admin/                        # staff journeys, desktop and phone
│   └── journey.spec.ts               # end-to-end: portal + admin together (PRD §13)
├── scripts/backup.mjs · restore-files.mjs · check-auth.mjs   # §8, §11.1
├── brand/                            # moved into packages/shared/assets when scaffolding
├── .env.example                      # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_GOOGLE_ENABLED
└── package.json                      # workspaces: apps/*, packages/*
```

Rules:
- `packages/shared` holds only things both apps need. Portal-only and admin-only screens stay in their app.
- Neither app imports from the other, enforced by an ESLint `no-restricted-imports` rule, so the portal build contains no admin code.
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
| `/profile` | Pending or approved | Profile |

A closed account cannot sign in. Signed-out screens, apart from `/terms`, give no phone or email; "Contact Charis" links to `https://foodsfromcharis.com/contact`. An admin account that signs in to the portal is told to use a separate distributor account and is signed out. These screens are for clarity; the database enforces both (§5).

Sign-in returns to the page that was asked for, only if it is a path inside the same app. The "check your email" screen always adds "If you already have an account, sign in or use Forgot password."

**Payment wording is the same on the dashboard, order list, order page, invoice and pay page:**

Terms used throughout: an order is **closed** when it is cancelled, or needs attention with `order_cancelled`. It is **payable** when it is awaiting payment, or needs attention (not closed) with a pending amount above zero. The **amount to pay** is the total of the current invoice version, or, in needs attention, the pending amount the admin recorded. An order **needs a receipt** when it needs attention (not closed) with `no_credit_found` or `wrong_receipt`; those always have nothing received and nothing pending. The invoice and pay pages show the **full** wording and, where the column says so, the account. The dashboard, order list and order page never show an account; where the account is shown they say the **short** text and link to the invoice. A current version with nothing pending at issue on an order that now has money pending is **out of date**. The first row that fits applies:

| Order | Account details | Wording |
|---|---|---|
| Closed as refunded (also after closing again) | hidden | "Cancelled and refunded. Do not pay.", the amount refunded and Charis's message. If the order is in needs attention, also "Charis is checking your receipt."; otherwise "I have already paid" |
| Closed, no receipt since closing | hidden | "Cancelled. Do not pay." with Charis's message and, if any PDF was ever ready, "I have already paid" |
| Closed, receipt received since | hidden | "Cancelled. Do not pay. Charis is checking your receipt." |
| Delivered | hidden | "Delivered on {date}" |
| Ready, delivery date passed | hidden | "Payment confirmed. Your delivery date, {date}, has passed. Contact Charis." |
| Ready | hidden | "Payment confirmed. Delivery date: {date}" |
| Confirmed | hidden | "Payment confirmed. Delivery is at least {n} days after Charis confirms payment, from {earliest date}. Charis will set your date." |
| Under review | hidden | "Receipt received, under review. Charis is checking its bank account. Do not pay again. Paid twice? Contact Charis." |
| Needs a receipt | hidden | "Charis needs another receipt. Do not pay again." with "Send corrected receipt" |
| Needs attention, `fully_received` | hidden | "Nothing more to pay. Charis is confirming your payment." |
| Payable, current PDF not ready or out of date | hidden | "Preparing your invoice", with "Retry"; "I have already paid" if an earlier version was ready |
| Payable, account not allowed | hidden | "Charis is updating its bank details. Do not pay until you receive a new invoice."; "I have already paid" |
| Needs attention, payable, something received | shown | Full: "Received ₦X. Pending ₦Y. Pay only ₦Y to this exact account by bank transfer outside this site, then tell us." with "I have paid". The total is labelled "Invoice total" with no copy button; only ₦Y has one. Short: "Received ₦X. Pending ₦Y." with "View invoice and pay" |
| Needs attention, `not_paid` | shown | Full: "We did not receive a payment. Pay ₦Y to this exact account by bank transfer outside this site, then tell us." with "I have paid". Short: "We did not receive a payment." with "View invoice and pay" |
| Awaiting payment | shown | Full: "Pay this exact account by bank transfer outside this site, then tell us." with "I have paid" and "One transfer for each invoice is easiest. If one transfer covers several invoices, say so in the note. Ordered by mistake? Contact Charis before paying." Short: "Awaiting payment." with "View invoice and pay" |
| Needs attention, anything else | hidden | "Charis is checking your payment. Do not pay again. You do not need to do anything unless Charis asks." with a smaller "Send another receipt" |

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
| `/orders/:id` | Detail, every invoice version, full timeline, internal notes, emails sent with Resend; "Cancel order", "Close as refunded", "Undo cancellation", "Reinstate after receipt", "Close again", "Issue revised invoice", "Issue a different total" | DASH-03/04 |
| `/orders/:id/review` | Invoice, amount due, receipts and earlier submissions side by side; accept, flag with the amounts received and pending, update the situation and those amounts, or "Return to review"; correct or void (AdminReview) | FR-06, FR-07 |
| `/orders/:id/reconcile` | Accept a payment that has no bank reference | AC-06.2 |
| `/orders/:id/schedule` | Confirmation time, earliest date; set or change delivery date (AdminSchedule) | FR-08 |
| `/orders/:id/complete` | Actual delivery date; "Undo delivery record" (AdminComplete) | FR-09 |
| `/distributors`, `/distributors/:id` | Profile, orders, emails with Resend; close or reopen the account, listing its open orders; change a lost login email (§5.1) | §8 |
| `/notifications` | Dashboard alerts; unsent emails; all emails, searchable by recipient, with Resend | NOT-03/04 |
| `/settings/*` | Products, prices, units, minimums, zones, locations, bank account, lead time, notification recipients, admins (list and Remove access), change history | §10 |

Screen behaviour that matters for correctness:
- **Accepting a payment** needs the amount received for this invoice, one or more bank credits (reference, date, amount), and the "I checked the bank" tick (AC-06.2/06.3). **All start empty and unticked and are never filled from the receipt or invoice.** The amounts must add up to the current invoice exactly. If a reference is already on another invoice, or an unreferenced credit has the same date and amount, the screen shows it and needs a tick and a reason (§7.4). The queue says "Reported amount matches invoice".
- **Accept and schedule** may appear as one form, but it calls two functions, so two events are recorded (PRD §7).
- **Empty, loading, success and disabled** states use these words everywhere: "Nothing here yet." (empty), "Loading…", "Saved." or the new status (success), and a disabled button says beside it what is missing (DES-07).
- **Actions with lasting effect** (cancel, close as refunded, undo, reinstate, return to review, void, issue a different total, close an account, change a login email, remove an admin) first show a confirmation that repeats the names and figures and says what the distributor will be emailed.
- **Queues** show the age of their oldest item and highlight anything waiting more than 24 hours.
- **Internal and customer text** are separate labelled fields (AC-06.10). In every function `internal_note` and `reason` are admin-only; `customer_message`, `customer_note` and `reason_category` are shown to the distributor.
- A repeat or stale call is shown as information ("Already confirmed by … at …"), not as a failure.

### 4.3 Data access pattern (both apps)

- **Reads:** `supabase.from('<view or table>').select(...)`, under the rules in §5.3. Admin screens read `admin_queue_counts`, `admin_order_list`, `admin_unsent_jobs` and `admin_money_totals`, so counts always reflect real states (DASH-01). Totals are for the current Lagos month, shown separately (DASH-06): **placed** = current invoice totals of orders issued in the month that are not closed; **cancelled** = totals of those that are closed; **refunded** = `refunded_kobo` of refunds recorded in the month, each counted once; **confirmed** = amounts of active confirmations made in the month.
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

- `place_order` issues invoice version 1 from the checkout snapshot. Admins issue later versions by hand: when the bank account changes (§5.5), or, as a one-off, when Charis agrees a lower total, or corrects one that was mistyped (§7.4). Items, quantities and prices are the same on every version. Each version snapshots its bank details, issue date, any agreed reduction with its reason, its total, and the amounts received and pending at issue.
- Each version has one PDF in the private `invoices` bucket, made by the `invoice-pdf` Edge Function from the saved snapshot with `pdf-lib`, `@pdf-lib/fontkit` and an embedded Nunito font (exact versions pinned). Before stage 3 is built, a sample must show the ₦ sign, logo and Nunito correctly on iPhone, Android and desktop.
- The PDF shows everything in PRD FR-04 (no tax or discount lines), the account, the transfer narration, version, issue date, any "Agreed reduction" with the reason, the **Invoice total**, and **Amount due**. If something had been received at issue it also shows "Received" and "Pending", Amount due is the pending amount, and the status is "Status at issue: Part paid"; otherwise "Status at issue: Unpaid". When the received amount equals the total it says "Nothing more to pay" and shows no account. It always says "Check the portal before paying. This invoice may have been replaced."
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
- Registering an existing verified email creates nothing, and registering an unverified one only re-sends the link (AC-01.2). `register_distributor` requires a verified email and an **accepted** terms version, stores it, locks the Auth user row, and returns the existing profile if called again. The terms text and its version live in `packages/shared`; a migration adds the new version to `terms_versions` in the same release. Earlier versions stay accepted until a later migration retires them, so the live app and a rollback keep working.
- **Profile changes.** Email change uses Supabase Auth with secure email change on (links to both addresses). **If the mailbox is lost (Decision),** an admin calls the phone number **on file**, confirms the person, and uses "Change login email": new email, reason, and a tick "I called the number on file and confirmed who they are". The screen shows when that number last changed, and warns if it was in the last 30 days. It calls the `change-login-email` Edge Function with the admin's own session:
  1. `begin_email_change` (as the admin; §7) locks the distributor, refuses an email used by another login (the same email is allowed, to clear a lost second code) or an account that is declined or closed, and in one transaction bans the login, deletes every session, every second factor, every non-email identity (so a linked Google account cannot get in), every `auth.flow_state` and `auth.one_time_tokens` row and every pending token of that user (a sign-in code already obtained would otherwise work for five minutes, ban or no ban), sets the password to null and records the change as unfinished.
  2. The function sets the new address through the Auth admin API.
  3. `finish_email_change` (server key only) in one transaction deletes all of those and clears the password again, marks it finished and lifts the ban, unless the account was closed meanwhile.
  
  If a step fails the login stays banned and the screen offers Retry. The person then uses "Forgot password" with the new address, which proves they own it. The old and new addresses and the project owner are all emailed. The dealer reference, orders and invoices are kept. An admin's own login cannot be changed this way (§5.4). Password change asks for the current password, or sets a first one for a Google user from a recent sign-in; Auth itself enforces both (§11.1), so a call that skips the screen is refused. "Connect Google" uses Auth manual linking; same-email Google sign-in links automatically. "Keep me signed in" starts unticked; without it the session is kept in `sessionStorage`.
- The login email in `auth.users` is the authoritative email. A trigger copies it to `distributors`; nobody edits that copy.
- **Allowed changes:** pending → approved, pending → declined, declined → approved, approved → closed, closed → approved. Each requires the version the screen showed. A mistaken approval is undone by closing the account with a message.
- **Declined:** sees the reason and contact details only. No products, prices or cart.
- **Closing (Decision).** `close_distributor` sets the status, bans the Auth user and deletes their sessions in one transaction. Auth refuses a banned user even with an unexpired token, and the database helpers below return nothing for a closed account, so access stops at once. A token issued before the closure stays refused after reopening (§5.2). Nothing is deleted. Open orders stay in the admin queues. If the person had paid but sent no receipt, an admin reopens the account, the receipt is sent, and the account is closed again; otherwise the orders are closed or finished as usual; their emails still go out, without account details. Closing also deletes their sign-in codes and pending tokens (as in step 1 above), and `reopen_distributor` deletes sessions, codes and tokens again before lifting the ban. **While a login email change is unfinished, reopening keeps the ban**; only Retry finishing the change lifts it. A reopened account is a normal approved account until it is closed again.
- A closed person can register again with another email. Approval is the control: the application shows matches on phone, business name or address.
- **Password recovery has two screens.** `/reset-password` (signed out) asks for the email; the link opens `/update-password`, which needs the recovery session. Both apps have both. Supabase refuses a password change without the second factor once one is enrolled, so an admin recovery session goes to `/second-factor` first. Distributors are not offered a second factor; if one exists, the portal says "Contact Charis", and an admin clears it with "Change login email". Links last 1 hour.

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
| `payment_confirmations`, `confirmation_credits`, `payment_reviews`, `staff_notes`, `order_events`, `delivery_schedules`, `delivery_completions` | — | — (views below) | read |
| `order_closures`, `terms_versions`, `notification_jobs`, `admin_notifications`, `settings`, `settings_history`, `admins` | — | — | read |
| `admin_*` views | no rows | no rows | read |
| Storage `receipts` | — | insert into own folder; no read, update or delete | no direct access |
| Storage `invoices` | — | — | no direct access |
| Storage `product-images` | public read | public read | write |

- A closed account gets nothing. Declined accounts and people with no profile get nothing except `my_account_status()` (status; for a declined account its reason; Charis's contact details) and, with a verified email and no profile, `register_distributor`.
- The cart policies check, on insert and update, that the cart belongs to `current_distributor_id()` and the variant is active; `qty` is an integer from 1 to 100,000 (a check constraint).
- Browser roles have no insert, update or delete grant on any table except the two cart tables, so audit rows cannot be changed or removed through the API.
- **Customer views** run with their owner's rights, are `security_barrier`, list their columns explicitly and filter by `approved_distributor_id()` in the view (`my_profile` by `current_distributor_id()`): `my_order_events` (only `visibility = 'customer'`; actor shown as "You" or "Charis"), `my_invoices`, `my_payment_confirmations` (amount, time, earliest date), `my_closures` (kind, amount refunded, date, customer message), `my_deliveries` (dates, customer notes, actual date). None returns `reason` or `internal_note`.
- **Admin views** use `security_invoker = true` and also `where is_admin()` (aggregates `having is_admin()`).
- `public_settings` exposes only `lead_time_days` and Charis's public contact details, to signed-in distributors.
- **Grants fail closed.** The first migration revokes default privileges on tables, sequences and functions in `public` from `anon`, `authenticated` and `service_role`, and function `execute` from `PUBLIC` for the migration role everywhere. Each migration then grants exactly what is listed: `anon` only `locations` (and it has no session to check); `authenticated` its RPCs, views and helpers; `service_role` only what the four Edge Functions need (`claim_notification_job`, `finish_notification_job`, `finish_invoice_pdf`, `finish_email_change` and their reads, executable by it alone). Trigger functions and every owner-only function live in a `private` schema that the API does not expose and `service_role` cannot use. pgTAP compares actual grants with the list, and checks that every table in §6.1 is in the table above.
- RPCs return only fields their caller may read.

### 5.4 Admin sign-in and the lead developer's checklists

Both apps use the same Supabase Auth, whose address is public. Cloudflare Access protects the **admin site**, not the data or the sign-in service. The data is protected as follows:

1. **Second factor (Decision):** every admin permission requires a TOTP-verified session (`aal2`), through `is_admin()`. A password alone, or a portal or Google sign-in, gives nothing.
2. **Role check** in the same helper.
3. **Supabase Auth settings** recorded in §11.1: minimum 12-character passwords, rate limits, current password required.
4. **Outer gate (Decision): Cloudflare Access** on `admin.foodsfromcharis.com`, with its `workers.dev` and preview addresses off, set up before it is opened. One-time code to listed emails, 24-hour sessions. The lead developer edits the list. Locally there is no Access; 1 and 2 still apply.

`my_admin_status()` is all an `aal1` session can read: not an admin, enrolling, or active, and whether a factor exists. Enrolling without a factor → enrol; any factor → enter the code; enrolled but not active → "Waiting for access"; not an admin → "This account doesn't have staff access" and sign out.

**Decision: there is no invite feature.** The lead developer adds and recovers admins with one checklist, used for the first admin, a new one, a returning one, a lost device or a lost password:

1. Add the email to the Access list.
2. If there is no Auth user, create one in the Supabase dashboard (confirmed, with a random password that is not kept). This is one of the hand steps listed in §7.
3. Run `private.open_admin_enrolment(email, name, reason)`. In one transaction it refuses a distributor's email, sets the password to null, deletes every session, factor, non-email identity, sign-in code and pending token (as in §5.1), lifts any ban, and records the admin as enrolling. An old password, session, token or device can no longer get in, before or after step 6 (§5.2).
4. The person opens the admin `/reset-password`, follows the email, sets a password and enrols.
5. **Speak to them** and confirm that they enrolled.
6. Run `private.activate_admin(email, reason)`. It requires enrolling status, a verified email and exactly one verified factor created after step 3.

If email is down, step 4 waits; another admin works meanwhile.

**Every owner-only call, and every `remove_admin`, is reported** by email to the address in `private.owner_contact`, saying who, what and when, with no account details. Owner-only functions need a reason and refuse while that address is empty, except `set_owner_contact`, which tells both the old address (if any) and the new one. The project owner and lead developer are the same person, so this is an **alarm** if somebody gets into that account, not a second check: **nobody independently checks the lead developer's changes, and the project owner accepts that** (30 November 2026). When there is a second person, add their address and have them confirm bank account changes by phone. Because "our bank account has changed" is a common fraud, a new account is always confirmed by calling a known number at Charis or the bank, never from the message that asked for it.

**Removing:** any admin presses Remove access, sees the person's name and email repeated, and gives a reason, which the owner notice includes. `remove_admin` deactivates, bans and deletes sessions, sign-in codes and pending tokens at once, and refuses the last active admin (it locks the table first). The lead developer then removes the email from Access, and compares the Access list with active admins every three months.

### 5.5 The bank account lock

**Decision:** admins can set the bank account, but only to the one the lead developer has locked in the database. Distributors see an account only when the two agree.

- `private.bank_account_lock` (one row): bank name, account name, account number, `required_text` (for example "Charis"). No API role, **including `service_role`**, can read or change it. Migrations never write to it.
- The lead developer sets it, as database owner, with `private.set_bank_account_lock(bank, name, number, required_text, reason)`. It refuses a name that does not contain `required_text`, a number that is not 10 digits, or an empty reason, and writes `private.bank_account_lock_history`. There is no extra secret key: whoever can run this already owns the database, so a key would add something to leak and no protection. Owner access is limited to the lead developer, with a second factor.
- Admins set the account with `set_bank_account`. It is saved only if it equals the lock after removing extra spaces and ignoring letter case. Otherwise nothing changes, the admin is told "This does not match the account approved by the lead developer", an attempt is written to `settings_history`, and a dashboard alert is raised. The lock's values are never shown.
- **The account is ready** only while the saved setting equals the lock. If not, no order can be placed, no invoice or revised invoice issued, and no distributor sees any account. Admins see a warning. Both tables are empty at first, which is also not ready.
- **An invoice's account is allowed** only while it equals the ready account. `my_payment_instructions(order_id)` is the only way an account reaches a distributor's screen (the PDF has its own rule, §4.6). It returns the amount to pay (§4.1) and checks all of: own order, approved, current version, PDF ready, allowed account, and payable (§4.1).
- **If the lock is set back** (for example after a typing mistake) and the account is ready again, an admin presses "Tell distributors they can pay" on the same queue, which lists payable orders that were sent the do-not-pay email, have an allowed account, and have had no invoice email since. `notify_can_pay(order_id, expected_version)` sends a new "invoice ready" email.
- **Changing account:** the developer sets the lock. In the same transaction, distributors with payable orders are emailed not to pay until they receive a new invoice. Nobody else is, so a distributor who has paid is not told to pay again. Everything above now hides the old account. An admin enters the new account; ordering resumes. Payable orders whose invoice has another account, or is out of date, appear in "Invoices needing a new version", worked out live from the data, so none is missed. **An admin issues each revised invoice by hand** with `issue_revised_invoice` (AC-04.8); the old version is marked superseded and kept.
- Setting the lock and placing an order or issuing an invoice lock the same row, so no invoice can be issued with an account that has just changed.
- If a distributor paid the old account, they can still submit the receipt; an admin checks and decides.
- Emails never contain account details; they link to the portal.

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
- `admins` — `user_id`, `display_name`, `email`, `role` (check `= 'admin'`), `status` (`enrolling` / `active` / `removed`), `enrolment_opened_at`, `activated_at`, `removed_by`, `removed_at`. Rows are kept, so past actions keep their name. Changes are written to `settings_history`.

**Catalogue and settings**
- `locations` — states/FCT and LGAs: `id`, `state`, `city_lga`, unique together. Seeded by migration with the 774 LGAs (768 in 36 states and 6 in the FCT); a test checks the counts, and the migration names its source. Admins can add a missing place with `create_location`. Registration, profile and zones use its ids; City/LGA is a picklist.
- `products` — name, category, description, image path, active, `version`.
- `product_variants` — `product_id`, size/variant label, `ordering_unit` (`unit` / `pack` / `carton`), `units_per_ordering_unit` (for example 12, shown as "Carton of 12"), `available`, `min_qty`, `qty_increment`, `version`.
- `variant_prices` — `variant_id` (unique), `price_kobo`, `version`. Separate so that prices can be hidden from applicants.
- `variant_restrictions` — `variant_id`, `zone_id`, `version`: cannot be ordered for that zone (e.g. yoghurt).
- `delivery_zones` — `state`, optional `location_id` (in that state), `charge_kobo` (null = unknown), `enabled`, `version`; `unique nulls not distinct (state, location_id)`.
- `settings` — one row: `lead_time_days` (check `>= 7`), `lead_time_basis` (check `= 'calendar'`), `bank_name`, `bank_account_name`, `bank_account_number`, seller legal and contact details, `notification_recipients`, `version`.
- `terms_versions` — `version`, `published_at`, `retired_at`. The latest is shown; any not retired is accepted. Changed only by migration.
- `private.bank_account_lock` and its history — §5.5. `private.owner_contact` — §5.4.
- `settings_history` — written by trigger on every catalogue, price, zone, settings and admin change: table, row id, actor (or "lead developer"), timestamp, old value, new value (PRD §10).

**Ordering**
- `carts`, `cart_items` — one cart per distributor; persists across sessions (AC-03.2). Rows hold only `variant_id` and `qty`.
- `orders`
  - identity: `order_number` (`CHR-ORD-…`), `invoice_number` (`CHR-INV-…`), both from sequences; `distributor_id`; `issued_at`; `idempotency_key` (unique per distributor); `request_hash`; `version` (goes up with every change)
  - status: `status` (enum below), `status_changed_at`
  - amounts (immutable, as placed): `subtotal_kobo`, `delivery_charge_kobo`, `total_kobo`. What is owed is the current invoice version's total. **Decision:** no VAT or tax, and no discounts, in this release; there are no fields or lines for them. The agreed one-off reduction on an invoice version (§7.4) is the only exception
  - snapshots (`jsonb`, immutable): `buyer_snapshot`, `seller_snapshot` (legal and contact details only, never bank fields), `delivery_address_snapshot`, `lead_time_snapshot`
  - payment: `payment_confirmed_at`, `lead_time_days_applied`, `lead_time_basis_applied`, `earliest_delivery_date` (set by the confirmation that started the clock)
  - delivery: `delivery_date`, `delivered_on` (from the active schedule and completion)
  - attention: `attention_category` (`no_credit_found` / `wrong_receipt` / `not_paid` / `short_payment` / `fully_received` / `overpayment` / `combined_transfer` / `duplicate_transfer` / `order_cancelled`) and `attention_message`, with `attention_received_kobo` and `attention_pending_kobo`, which the admin enters; shown to the distributor as §4.1 says
- `order_items` — snapshot per line: product name, variant label, ordering unit and units in it, `unit_price_kobo`, `qty`, `line_total_kobo`.
- `invoices` — admin-only: `id`, `order_id`, `version_no` (unique together), `issued_at`, `issued_by`, `reason`, `total_kobo`, `reduction_kobo`, `reduction_reason` (shown to the distributor), `received_at_issue_kobo`, `pending_at_issue_kobo`, `bank_snapshot`, `pdf_status` (`pending` / `ready`), `pdf_sha256`, `pdf_ready_at`, `superseded_at`. The row and its file never change apart from the PDF and superseded fields.

**Payments**
- `payment_submissions` — what the distributor *reported*, never updated: `order_id`, `idempotency_key` (unique with `order_id`), `request_hash`, `reported_amount_kobo`, `payment_date`, `payer_name`, `bank_txn_ref`, `note`, `submitted_at` (AC-05.8).
- `submission_files` — `id`, `submission_id`, `storage_path` (unique), `mime_type`, `size_bytes`.
- `payment_reviews` — append-only: `order_id`, `submission_id`, `outcome` (`flagged` / `reopened` / `confirmed` / `corrected` / `voided`), `reason_category`, `received_kobo`, `pending_kobo`, `reason`, `customer_message`, `by`, `at` (AC-07.1, AC-07.3); outcomes also include `amounts_updated`.
- `staff_notes` — append-only: `id` (chosen by the app, so a repeat adds nothing), `order_id`, `context`, `note`, `by`, `at`.
- `payment_confirmations` — what an admin *accepted*: `order_id`, `invoice_id` (the version accepted), `confirmed_amount_kobo` (equals its total), `manual_reconciliation` (true when there is no bank reference), `reconciliation_reason`, `bank_checked` (must be true), `confirmed_by`, `confirmed_at`, `lead_time_days`, `lead_time_basis`, `superseded_by`, `voided_at`, `correction_reason` (AC-07.5). Partial unique index on `order_id` for rows neither superseded nor voided.
- `confirmation_credits` — `confirmation_id`, `bank_txn_ref` (as typed), `ref_key` (normalised), `manual` (true when the bank gave no reference), `credit_date`, `bank_amount_kobo` (the whole credit on the bank statement), `amount_kobo` (the part for this invoice, never more than the whole), `payer` and `statement_line` (required when manual), `shared_with` (order ids acknowledged), `shared_reason`, `similar_to` (order ids acknowledged as different credits), `similar_reason`. Unique (`confirmation_id`, `ref_key`).

- `order_closures` — append-only: `order_id`, `kind` (`unpaid` / `refunded` / `closed_again`), `previous_status`, `previous_category`, `previous_message`, `previous_received_kobo`, `previous_pending_kobo`, `refunded_kobo`, `refund_date`, `refund_note` (the last three only on a `refunded` row, of which an order has at most one), `reason`, `customer_message`, `by`, `at`, `reopened_by`, `reopened_at`.
- `email_changes` — admin-only: `distributor_id`, `old_email`, `new_email`, `reason`, `phone_called`, `by`, `at`, `finished_at`.

**Delivery and history**
- `delivery_schedules` — every date ever assigned: `order_id`, `delivery_date`, `customer_note`, `reason` (admin-only, required when it replaces a date that is still active), `set_by`, `set_at`, `voided_at` (AC-08.6).
- `delivery_completions` — `order_id`, `delivered_on`, `received_by`, `completed_by`, `completed_at`, `voided_at`, `correction_reason`. One active row per order.
- `order_events` — the timeline: `order_id`, `type`, `actor_id`, `actor_role`, `at`, `visibility` (`customer` / `internal`), `data jsonb`. Written by every RPC. A `customer` event holds customer-safe data only.
- `notification_jobs` — `event_type`, `order_id` or `distributor_id` or neither (test), `recipient`, `template`, `payload`, `status` (`pending` / `sending` / `sent` / `failed` / `unknown` / `skipped`), `claimed_at`, `last_error`, `sent_at`, `replaced_by`.
- `admin_notifications` — dashboard notifications, with `read_at`.

**Money and quantity checks, enforced by the database.** Prices, credits, confirmed, reported and refunded amounts are above zero. Charges, received, pending and reductions are zero or more. When pending is above zero, received plus pending equals the current invoice total. By category: `no_credit_found` and `wrong_receipt`: both zero; `not_paid`: received zero, pending the total; `short_payment`: both above zero; `fully_received`: received the total, pending zero; `overpayment`: received above the total, pending zero; `combined_transfer` and `duplicate_transfer`: pending zero; `order_cancelled`: not checked. These hold after **every** function that changes them. A refund is at most what was received or confirmed. `bank_amount_kobo` is at least `amount_kobo`. Minimum and increment are at least 1, and allowed quantities are minimum + k × increment. The screens turn typed naira into kobo with whole-number arithmetic (no floating point) and refuse more than two decimals.

### 6.2 Order status

```mermaid
stateDiagram-v2
  [*] --> awaiting_payment: place_order
  awaiting_payment --> payment_under_review: submit_payment
  awaiting_payment --> cancelled: cancel_order
  payment_under_review --> payment_needs_attention: flag_payment
  payment_under_review --> payment_confirmed: confirm_payment / reconcile_payment
  payment_needs_attention --> payment_under_review: submit_payment (not if closed) / reopen_review
  payment_needs_attention --> payment_needs_attention: submit_payment (if closed) / update_amounts
  payment_needs_attention --> cancelled: cancel_order (nothing received) / close_refunded (something received)
  cancelled --> payment_needs_attention: submit_payment (order_cancelled)
  cancelled --> payment_under_review: reopen_review (closed again)
  cancelled --> awaiting_payment: reopen_order
  cancelled --> payment_needs_attention: reopen_order
  payment_confirmed --> ready_for_delivery: schedule_delivery
  payment_confirmed --> payment_under_review: void_confirmation
  payment_confirmed --> cancelled: close_refunded
  ready_for_delivery --> ready_for_delivery: reschedule_delivery
  ready_for_delivery --> payment_under_review: void_confirmation
  ready_for_delivery --> cancelled: close_refunded
  ready_for_delivery --> delivered: complete_order
  delivered --> ready_for_delivery: reopen_delivery
```

- **Overdue** is derived: `ready_for_delivery` and `delivery_date` before today in Lagos (AC-08.8). Nothing is auto-marked delivered.
- **Nothing is delivered unpaid (Decision).** Every payment is reconciled by an admin before an order can be scheduled, and a payment cannot be voided once the order is delivered. If the delivery was recorded by mistake, reopen it first, then void. If goods really left and the money is later found to belong to another order, the other order is accepted with the shared reference acknowledged and a reason, and Charis settles the difference outside the app.
- **Part payments (Decision).** The admin records how much was received and how much is pending, and can update both as money arrives. They must add up to the current invoice; the database refuses figures that do not, and the screen names both. When the rest arrives the admin accepts the payment with every credit. If Charis agrees to take less, which should be a one-off, the admin issues a new invoice for the lower total, with the reason, that replaces the old one (§7.4). A mistyped total is replaced the same way. If the distributor and Charis disagree, Charis refunds outside the app and the admin closes the order as refunded.
- `reopen_review` returns the **existing** submission to review, for example when a credit arrives late, or reinstates an order that was closed unpaid and then paid. It is the **only** way a receipt reopens a closed order: further receipts are recorded and change nothing else. It is refused for an order closed as refunded, and it marks every open closure of the order reopened.
- **Closing (Decision):** `cancel_order` from awaiting payment, or from needs attention when nothing was received (`received_kobo = 0`, which includes a closed order). **Refunding is a manual process:** Charis sends the money back first, then an admin records it with `close_refunded` and the amount, from payment confirmed, ready for delivery, or needs attention with something received. It keeps the confirmation and its credits as history and voids any schedule. It is **final**; the confirmation screen repeats the order, distributor and amount before saving. A mistake found later is recorded in a staff note. Neither closing works while under review or delivered. A receipt sent for a closed order is kept and goes to, or stays in, needs attention with `order_cancelled`, never straight to review (FR-07). Every closing sets received and pending to zero (the earlier figures stay in `order_closures`), and a receipt for a closed order leaves them zero. Closing it again ("Close again", `cancel_order`) keeps the earlier kind, so a receipt sent after a refund is checked, noted and closed again.
- **Undoing a closing (Decision):** `reopen_order` returns an order closed unpaid, with no receipt since, to the status, category, message and amounts it had. It is refused if that was `order_cancelled`; "Reinstate after receipt" (`reopen_review`) works there, also after closing again. A refund is final.
- Nothing expires and no stock is reserved (**Decision**).

---

## 7. Business operations (RPC functions)

Every function runs in one transaction, in this order: lock the rows it needs → check the caller (live session, role, approval) **after** the locks → **for keyed functions, look up the key and return the original result** → check the version and status → do the work → write the audit event and any notification job → return the fields the caller may read. Functions are `security definer` with a fixed `search_path`. Every function reads the time once, after taking its locks, from `private.clock_now()`, which is `clock_timestamp()`.

| Function | Caller | Does | PRD |
|---|---|---|---|
| `my_account_status()`, `my_admin_status()`, `my_attempt(kind, order_id, key)` | signed-in | §5.3, §5.4, §4.4 | §3 |
| `register_distributor(profile, terms_version)` | verified email, no profile | creates profile and dealer reference; event; admin alert and email | FR-01 |
| `update_profile(fields)` | pending or approved | changes contact, business, phone, location and address only; event | AC-01.5 |
| `approve_distributor`, `decline_distributor`, `close_distributor`, `reopen_distributor` `(id, expected_version, customer_message, internal_note)` | admin | §5.1; review; event; email. Message required to decline or close | Decision |
| `quote_cart()` | pending or approved | lines and blocking codes (§4.1). Approved only: prices, charge, total, address, and a `quote_hash` over all of it and the ready bank account | FR-03 |
| `place_order(idem_key, quote_hash)` | approved, verified | §7.2; recomputes the quote; if the hash differs returns the new quote and creates nothing (AC-03.6); refuses if anything blocks, including the bank account not being ready (AC-04.6); creates order, items, snapshots and invoice version 1; removes the ordered items | FR-03, FR-04 |
| `my_payment_instructions(order_id)` | approved, owner | the account, if allowed (§5.5); otherwise a wording code (§4.1) | FR-04 |
| `submit_payment(order_id, idem_key, amount, date, payer, ref, note, file_paths)` | approved, owner | awaiting payment, needs attention or cancelled, once any version's PDF has been ready; validates (§4.5); moves the order as §6.2 says; raises the version; admin alert and emails; never touches the delivery clock (AC-05.10) | FR-05 |
| `flag_payment(order_id, expected_version, reason_category, received, pending, customer_message, internal_note)` | admin | *under review* → *needs attention*. Category, both amounts and a message are required (AC-06.9), under the §6.1 category rules; refuses `order_cancelled` | FR-06, FR-07 |
| `update_amounts(order_id, expected_version, reason_category, received, pending, customer_message)` | admin | needs attention, not closed; same rules as `flag_payment`; review row; email | FR-07 |
| `reopen_review(order_id, expected_version, reason, customer_message)` | admin | both texts required; *needs attention*, or *cancelled* whose latest closure is `closed_again`, → *under review* with the latest submission; not for a refund closure; emails the distributor not to pay again | FR-07 |
| `confirm_payment(order_id, expected_version, invoice_id, credits[], shared_with, shared_reason, similar_to, similar_reason, internal_note, bank_checked)` | admin | §7.4; every credit referenced; `invoice_id` is the current version and the credits add up to its total. *Under review*: sets the clock and lead time once (AC-06.5); → *payment confirmed*; email | FR-06, FR-07 |
| `reconcile_payment(order_id, expected_version, invoice_id, credits[], shared_with, shared_reason, similar_to, similar_reason, reconciliation_reason, internal_note, bank_checked)` | admin | the override: at least one credit is manual (no reference; payer and statement line required). Same statuses, total rule and effects. §7.4 | AC-06.2 |
| `correct_confirmation(order_id, expected_version, credits[], shared_with, shared_reason, similar_to, similar_reason, reconciliation_reason, reason, bank_checked)` | admin | confirmed, ready or delivered. Credits may be referenced or manual and still add up to the accepted invoice. Replaces the details under the §7.4 rules; keeps the original, `confirmed_at` and the clock | AC-07.5 |
| `void_confirmation(order_id, expected_version, reason, customer_message)` | admin | confirmed or ready only. Both texts required. Voids the confirmation and any active schedule, clears the clock and dates, → *under review*; the credit can be used on the right order; email. A later acceptance starts a new clock | AC-07.5 |
| `cancel_order(order_id, expected_version, reason, customer_message)` | admin | §6.2; both texts required; records the closure; event; email | Decision |
| `close_refunded(order_id, expected_version, refunded_amount, refund_date, refund_note, reason, customer_message)` | admin | §6.2; all required, date not in the future; event; email | Decision |
| `reopen_order(order_id, expected_version, reason, customer_message)` | admin | §6.2; event; email | Decision |
| `issue_revised_invoice(order_id, expected_version, reason, customer_message)` | admin | payable (§4.1), account ready, and the current version has another account or is out of date (§4.1); new version with the same total, old one superseded (§5.5) | AC-04.8 |
| `issue_reduced_invoice(order_id, expected_version, new_total, received, reduction_reason, reason, customer_message)` | admin | awaiting payment; needs attention except closed, `no_credit_found` and `wrong_receipt` (update the situation first); or **under review**, when `received` must equal `new_total` (the order stays under review, to be accepted next, and nobody is asked for the difference). `received` is stored only as `received_at_issue_kobo`, and must be null in every other status, where the recorded amount is used (zero while awaiting payment). Account ready. `new_total` differs from the current total, is above zero, not below what was received, and **never above the order's original total**, so a mistyped one can be put right. All texts required (the reduction reason is not needed when the total returns to the original). New version, old one superseded. In needs attention it sets pending to the new total less what was received and the category to `not_paid`, `short_payment` or `fully_received` to match, and writes a review row. When fully received, the admin then uses `reopen_review` to accept. Email | Decision |
| `schedule_delivery(order_id, expected_version, date, customer_note)` | admin | *payment confirmed* and the date rule; → *ready*; email | FR-08 |
| `reschedule_delivery(order_id, expected_version, date, customer_note, reason)` | admin | *ready*, date rule, both texts required; keeps the old date; email | FR-08 |
| `complete_order(order_id, expected_version, delivered_on, received_by, internal_note)` | admin | *ready* and the date rule; → *delivered*; email | FR-09 |
| `reopen_delivery(order_id, expected_version, customer_message, reason)` | admin | *delivered* → *ready*, schedule kept. Both texts required. Keeps the voided completion; email | FR-09 |
| `add_staff_note(note_id, order_id, note)` | admin | any status; a repeated id adds nothing | DASH-03 |
| `begin_email_change(distributor_id, expected_version, new_email, phone_called, reason)` | admin, through `change-login-email` | §5.1 | Decision |
| `notify_can_pay(order_id, expected_version)` | admin | §5.5; payable, current PDF ready, account allowed; email | AC-04.8 |
| `set_bank_account(bank, name, number, expected_version)` | admin | §5.5 | §10 |
| `create_*` / `update_*` for product, variant, price, zone, location; `set_variant_restriction`; `update_settings` (everything except the bank account and terms) | admin | against the version shown; history by trigger. A variant cannot be made available without unit, units in it, price, minimum and increment. Seller details and recipients cannot be emptied | §10 |
| `remove_admin(user_id, reason)` | admin | §5.4 | §3 |
| `mark_notification_read(id)`, `resend_notification(job_id, confirm_possible_duplicate)`, `send_test_notification()` | admin | §9 | NOT-03/04 |

Owner-only functions, in `private`: `open_admin_enrolment`, `activate_admin`, `set_bank_account_lock`, `set_owner_contact`, `mark_pdf_missing`, `after_restore`. Each writes history and sends an owner notice. **The only changes ever made to production by hand** are these, and: creating an Auth user for a new admin (§5.4), setting or rotating the two kinds of Vault value (function addresses and the webhook secret, with `vault.create_secret` / `vault.update_secret`, written in the runbook, followed by a test notification and a dated note), the Auth settings in §11.1, the personal data checklist below, and the steps of §8's recovery. The Access list and Cloudflare settings are outside the database and are changed only as §5.4 and §11.1 say. CLAUDE.md points here.

**Removing personal data (Decision): by hand, on request.** There is no built function in this release. The lead developer checks that no order is open and that any period the law or Charis requires has passed, takes a backup, then, recording each step and the request in a dated note kept with the owner notices: (1) closes the account if it is approved; (2) deletes its receipt files **through the Storage API** (Supabase says SQL leaves them behind) and from the off-site copies; (3) replaces names, email, phone, address, payer, note and free text in the profile, events, snapshots' contact fields, submissions, credits, deliveries, notes, jobs and email changes, for that person's rows only; (4) deletes the Auth user (`distributors.user_id` is nullable, `on delete set null`; actor ids have no foreign key). Copies in the weekly dumps age out after 8 weeks. Amounts, dates, references, order lines and **issued invoice PDFs, with the buyer's name and address on them**, stay as business records (said in the terms; Charis's adviser confirms it before launch). The snapshots' immutability trigger allows only this owner step. It is rehearsed once in stage 6. The note also says to repeat the steps after any restore from an older backup.

### 7.1 Date rules

```sql
earliest_delivery_date :=
  (payment_confirmed_at at time zone 'Africa/Lagos')::date + lead_time_days_applied;
-- e.g. confirmed 1 Oct 14:00 WAT, 7 days → 8 Oct
```

- A delivery date must be on or after the later of `earliest_delivery_date` and today in Lagos.
- `delivered_on` must be on or after the Lagos date of the order's **first** confirmation, voided or not, and not after today in Lagos. **Decision:** it may be before the earliest date; the true date is recorded.
- A credit date must not be after today in Lagos.
- Lead time and basis are copied at confirmation, so later settings changes never move an order (AC-08.5). Credit dates are never used here (AC-06.6).
- Screens, invoices and emails say "at least {n} days after Charis confirms payment". Invoices always print the number saved at issue, followed by "The lead time in force when payment is confirmed applies"; order screens show `lead_time_days_applied` once confirmed. Only the scheduled date is shown as the delivery date.
- **Decision:** calendar days. Working days are not built.

### 7.2 Concurrency and repeats

- **`place_order`:** locks the bank lock and settings rows `for share`, then the cart row, looks up `(distributor_id, idem_key)`, then locks the cart items and computes the quote from them. Same key and hash → the original order, even though the cart is now empty. Same key, different hash → refused, with a link to the original. A second tab with another key waits, then finds the items gone. Only the items read are removed.
- **`submit_payment`:** locks the order, then looks up `(order_id, idem_key)` **before** the status check. Same request → the original. Different content → refused.
- **Version.** Orders can return to an earlier status, so status alone is not enough. Every admin order function except `add_staff_note` requires `expected_version` to match. On any mismatch, including a repeat of the caller's own successful call, nothing changes and the current state is returned ("Already confirmed by X at …"). `place_order` also locks the distributor row `for share`, and `close_distributor` locks it `for update`, so an order is placed either before the closing or not at all. An admin call that was waiting when its admin was removed is refused, because the caller is checked after the locks. `submit_payment` also raises the version, so an admin cannot close or decide an order on a screen that has not shown the new receipt.
- **Bank account.** `set_bank_account_lock` and `set_bank_account` lock the lock and settings rows `for update`; `place_order`, `issue_revised_invoice` and `issue_reduced_invoice` lock them `for share`.
- **Lock order** is always bank lock, settings, distributor, cart or order, then bank credits in sorted order (§7.4).

### 7.3 Delivery zone matching

A row matching the profile's location wins over a row with only the state. No matching row, a disabled row or a null charge blocks checkout. A matched city row never falls back to the state row. Variant restrictions are checked against both the city row and its state row.

### 7.4 Accepting a payment

**Decision:** admins check the bank, talk to the distributor if needed, and decide. The app records the decision; it does not match, split or allocate money. It stops only accidents.

- **Reference required.** `confirm_payment` needs one or more credits, each with a reference, credit date and the amount of it that is for this invoice. `confirmed_amount_kobo` must equal their sum. Several credits for one invoice are several rows.
- **Always the full invoice.** The credits must add up exactly to the current invoice version's total. Extra money received is noted and settled outside the app. **If Charis agrees to accept less (Decision: a one-off, not a routine)**, the admin first issues a new invoice for the lower total with the reason, using `issue_reduced_invoice`; it replaces the old one, its PDF shows the reduction (from the original total) and why, and the payment is then accepted against it.
- **Reference already used.** `ref_key` is the reference in upper case with everything except letters and digits removed, and cannot be empty. If it is on an active confirmation of another order, the call is refused and names that order. The admin may repeat it with that order in `shared_with` and a `shared_reason`, for one transfer that covers several invoices. If yet another order has used it since, the call is refused again. That is the only way one credit can be on two invoices (AC-06.8). The same reference twice in one confirmation is refused, and two manual credits in one confirmation with the same date and whole amount need a `similar_reason`.
- **No reference.** `confirm_payment` refuses. The admin uses `reconcile_payment` on its own screen, where each credit is either referenced or manual and at least one is manual. If an active confirmation on another order has a credit with the same date and the same **whole bank amount**, and either has no reference, the call is refused and names it; the admin may repeat it with that order in `similar_to` and a `similar_reason` saying why it is a different credit. Both are stored. `confirm_payment` makes the same check against active credits that have no reference, with the same acknowledgement. It is labelled "Manually reconciled" everywhere.
- **Race.** Before checking, these functions and `correct_confirmation` take transaction advisory locks, in sorted order, on every `ref_key` and on every (credit date, whole bank amount) involved, old and new.
- A voided or superseded confirmation never blocks another order.

---

## 8. Files and storage

| Bucket | Access | Contents | Rules |
|---|---|---|---|
| `receipts` | **private** | payment evidence | path `{distributor_id}/{attempt_key}/{file_uuid}`; insert only, own folder, approved only; no browser read, update or delete; 10 MB; `application/pdf, image/jpeg, image/png` |
| `invoices` | **private** | one PDF per invoice version | path `{invoice_id}.pdf`; written once by `invoice-pdf`; no browser access |
| `product-images` | public read | catalogue photos | write by admins only |

**Viewing.** Signed links work for anyone who has them until they expire, which AC-05.9 does not allow, so none are used. `get-receipt` and `invoice-pdf` are called with the user's own session. Each asks the database as that user (`can_read_receipt`, `can_read_invoice`, or `can_make_invoice_pdf` to make one; §5.2), and only then reads the file with the server key and streams it with `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`. The address alone returns 401. Nothing can stop a permitted person sharing a file they downloaded. Emailed links always go to a page that requires sign-in (NOT-05, NOT-06).

**Backup.** Supabase database backups do not contain stored files, and they live inside the account they protect. `npm run backup` therefore takes both an encrypted database dump (kept for 8 weeks) and a copy of new receipts and invoices, to a location outside Supabase, with a manifest of path, size and SHA-256. It only adds files, except those on the personal-data removal note. It runs from the lead developer's machine with a server key held in their password manager and used for nothing else; the encryption key has a second copy kept offline in a safe place. It prints and saves its last success on that machine; the owner checks it **by hand every week** from a calendar reminder. Nothing in the app shows it. Cadence (**Decision**): weekly and before every migration, so up to 7 days of files could be lost, against up to 24 hours of database records. Owner, location, retention and accepted loss are a launch gate. The key is replaced when the owner or machine changes.

**Restoring files.** Database first, then `npm run restore:files`: it decrypts, checks each file against the manifest, uploads to the original path with overwrite (a Supabase restore already lists the files; after a dump it does not, and the upload lists them), downloads it back, and stops on any difference. It then lists every receipt and invoice row with no file. For a lost receipt the admin asks the distributor to send it again (`submit_payment` is allowed while the order is open; otherwise it is kept as a note). For a lost PDF the lead developer runs `private.mark_pdf_missing(invoice_id, reason)`, and Retry makes it again with its new hash. Stage 6 proves this on a stack restored from a dump. With nobody else to do it, the lead developer follows **only the written steps**; that the check is not independent is accepted (§14).

**Bringing the service back in a new project**, if production is lost:

1. Roll out a maintenance build of both apps.
2. Create the project and restore Supabase's latest backup or, if that is not available, the latest dump (it holds the `public`, `private` and `auth` data). A new project does not bring back triggers and policies on `auth` and `storage`, so re-apply `supabase/managed-schema.sql`, the repeatable part of the migrations that makes them and the three buckets with their privacy, size and type settings, and run `check:auth`, which compares those triggers, policies, grants and buckets with the expected list. Keep the API closed to everybody but the lead developer until step 9.
3. Run `private.after_restore(reason)`: it deletes every session, marks unsent jobs skipped, deactivates **every admin**, and advances the order, invoice and dealer-reference sequences by 10,000, so no number already sent out is used again.
4. Restore the files and deal with any that are missing (above).
5. Deploy the four Edge Functions, set every function secret and Vault value, add the new project's callback to the Google client, and work through every other row of the configuration table in §11.1. Run `check:auth`.
6. Read every owner notice since the backup and repeat what each one records: bank lock, owner contact, login email changes, personal data removals, admins removed. Re-enrol each admin who should still have access, by the checklist in §5.4, checked against the Access list.
7. Using Resend's sent list since the backup (its retention is a launch gate; see §11.1), close again any account that was closed, decline or approve again as it shows, and list orders and confirmations that were lost.
8. Set both Workers' Supabase variables, rebuild, and run the smoke check, a receipt and an invoice included.
9. Reopen. Distributors whose orders were lost place them again; money paid against a lost invoice is accepted on the replacement by the normal functions, with a note naming the lost number. The delivery clock starts again, and Charis may choose an earlier actual date (§7.1).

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
  F->>F: still relevant?
  F->>R: send email (idempotency key = job id)
  F->>Q: sent / failed / unknown / skipped
```

- Jobs are created inside the business transaction. An email failure can never undo the business event (NOT-02).
- **Webhook.** A migration creates triggers on `notification_jobs` and `invoices`, using `pg_net`. Function addresses and a webhook secret are read from Supabase Vault. If one is missing, or queuing the call fails, the trigger catches it and leaves the row `pending`; it never fails the business transaction. `change-login-email` and `get-receipt` use the caller's session, checked by the function. `send-notifications` has gateway JWT checking off, compares the secret header and refuses everything else; `invoice-pdf` also has gateway JWT checking off and checks for itself: that secret (make only), or a user session (make and download). Both take only an id. `pg_net` holds the header briefly in its queue table, so this secret is used for nothing else. To rotate it: set the function secret, set Vault, send a test notification, then resend anything that became unsent in between.
- **Claim.** `claim_notification_job` changes `pending` to `sending` for one caller, after making the checks below **inside the database**, or marks the job `skipped`. The function that sends never needs the bank lock. A repeated webhook claims nothing and stops.
- **Outcomes.** A definite refusal from Resend is `failed`. A timeout, server error or lost response is `unknown`. A retry within the function reuses the same Resend idempotency key (kept 24 hours).
- **Content.** Emails use the job's saved `payload`. The app's own text in an email never states an account or an amount to pay; it says to check the portal (Charis's message is included as written). The claim checks the event is still true (NOT-01). **For a closed order only the cancelled, refunded, reopened and cancelled-order receipt emails are ever sent,** built from the order's current closure. Pressing Resend on any other email of a closed order sends the order's "cancelled" or "cancelled and refunded" email instead, and says so:

| Template | Sent only if |
|---|---|
| invoice ready (with how to pay and a link, never account details) | that version is current, the order is payable, the account is allowed, and not out of date, and no receipt or review has been recorded since the **original** job was created (a Resend keeps that time; `notify_can_pay` starts a new one) |
| new invoice, nothing more to pay | that version is current, and the order is `fully_received`, under review, or confirmed, ready or delivered |
| do not pay until you receive a new invoice | payable, and the current version's account is still not allowed |
| payment submitted (admin and distributor) | that submission is the latest, and the order is under review or closed. Closed orders use their own wording: "Received. This order was cancelled. Do not pay. Charis will check." |
| correction requested; amounts updated | that review is the latest, **the order is still in needs attention, not closed, with that review's category, received and pending**. A receipt sent since, or a new total, stops it |
| review reopened | that review is the latest, and the order is under review |
| payment confirmed | an active confirmation has the same `confirmed_at`, and the order is not closed |
| confirmation withdrawn (says Charis is checking; never asks for payment) | no later active confirmation, and the order is not closed |
| delivery date set or changed; delivered | that schedule or completion is still active, and the order is not closed |
| delivery record corrected | no later completion |
| order cancelled; cancelled and refunded | the order is closed, and that closure (or the refund) still stands |
| order reopened | no later closure, and the order is still in the status it was reopened to, with no receipt since |
| owner notice (§5.4) | always |
| application approved or declined; account closed or reopened | that review is the latest |
| new application (admin) | still pending |
| login email changed (old, new and owner addresses) | always |
| test | always |

- **Admin view.** A count on the admin home and a list on `/notifications` show `failed`, `unknown`, `pending` older than 5 minutes and `sending` older than 10 minutes (NOT-03). "Sent" is shown as "Accepted by the email provider". All jobs can be found by recipient, order or distributor, with Resend.
- **Resend.** `resend_notification` locks the old job, refuses one already replaced or skipped, creates a new job with the same payload, and links it with `replaced_by`. The recipient is looked up again, so a corrected address works; both stay recorded. Alarm emails (login email changed, owner contact changed) keep their saved recipient. A job the claim skips stays skipped, and the admin is told why. A stale `pending` job is marked failed first. For `unknown`, stale `sending` or `sent` (for example after a bounce), the admin is told the first may have arrived and must confirm.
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

Everything is built and tested locally. Nothing is deployed until the full journey (PRD §13) passes on the local stack.

| | Local (build and test) | Production (at launch) |
|---|---|---|
| Portal | `npm run dev -w apps/portal` → `http://localhost:5173` | Cloudflare Worker `charis-portal` → `distributors.foodsfromcharis.com` |
| Admin | `npm run dev -w apps/admin` → `http://localhost:5174` | Cloudflare Worker `charis-admin` → `admin.foodsfromcharis.com`, behind Access |
| Database, sign-in, storage, functions | Supabase CLI (`supabase start`, runs in Docker): Postgres, Auth, Storage, Edge Functions and a local mail inbox | Supabase project `charis-platform-prod` (Pro plan) |
| Email | `EMAIL_MODE=log` (recorded, not sent); Auth emails in the local inbox | Resend |
| Data | `supabase/seed.sql`: test products, distributors in each status, two admins, and a marked test bank account in the lock and the settings | Real |

Local setup needs Node.js, Docker Desktop and the Supabase CLI. `supabase db reset` rebuilds the local database from the migrations and seed in seconds, so every test run starts clean. Google sign-in can be tested locally once a Google OAuth client is created; until then, email sign-up covers the same journey.

**Before launch**, also check the production builds locally: `npm run build` for each app, then `npx wrangler dev` in each app folder serves the built files with the same Cloudflare settings production will use, including the page-refresh routing.

### 11.1 Launch

**Gates.** All must be recorded as met, by a named person, before step 1:

| Gate | Needed |
|---|---|
| Business settings | Approved prices, units, minimums, zones and charges, seller details, bank account, notification recipients, terms and privacy notice |
| Decisions | The project owner has read the delegated decisions in §14 and changed any they disagree with |
| Design | Charis has reviewed the screens on phone and desktop (DES-10) |
| Wording | No screen, email, PDF or terms text contains a square-bracket placeholder, and every row of the wording table in §4.1 has been seen on a screen and agreed |
| Evidence | Every check in §12 has run and passed locally, and the hosted proof in §13 has passed |
| People | The lead developer's own logins and second factor, with recovery codes kept offline, for Supabase, Cloudflare, GitHub, Resend and Squarespace; at least one admin; a named person for the daily email check and uptime alerts. There is no backup for the lead developer: while they are unavailable nobody can change the bank account, recover an admin, release or restore. The project owner accepts this and will name a backup when there is one |
| Facts | Every item in "Facts only Charis can supply" (§14) entered |
| Operations | Backup location, retention and accepted loss; expected daily email volume checked against Resend's current limits; how long Resend keeps its sent list, which must be at least 8 days (if it is shorter, the weekly backup also exports `notification_jobs`); how Supabase restores a backup into a new project, and when the first one exists, checked in its current documentation |
| Google | OAuth client configured and tested, or the project owner has agreed in writing to launch without it |

Then, in this order:

1. Move the domain's DNS to Cloudflare (§11.3). This does not move the website.
2. Verify the Resend sending domain.
3. Create the production Supabase project. `supabase/seed.sql` is never run against it: `db push` does not run it, and it stops unless the database is local. Work through the configuration table below. Run `supabase db push` and deploy the Edge Functions. Run `private.set_owner_contact` and confirm that its notice arrives. Set up the uptime check, including reading one row of `locations` with the publishable key, and see it pass and fail once.
4. Create the Cloudflare Access application for `admin.foodsfromcharis.com`, then the admin Worker with its `workers.dev` and preview addresses off. Attach `admin.` and confirm that an unlisted person is refused.
5. Add the first admin with the checklist in §5.4. The lead developer sets the bank account lock; an admin enters the same account and the approved settings.
6. Create the portal Worker and attach `distributors.`.
7. **Production smoke check**, creating no distributor or order: `/version.json` on both sites shows the released commit; deep links refresh; sign-in pages work; an anonymous call to each table, view and function is refused, except reading `locations`; admin sign-in requires the code; an admin password reset works through the code; an account different from the lock is refused; `send_test_notification` arrives and shows as accepted; a verification email arrives for a Charis address that does not then register; the unsent list is empty; `npm run check:auth` passes.
8. Restore drill, part one: restore the production database backup into a separate project and check it opens. Delete that project. If the first backup does not exist yet, wait for it before step 9. Run the file backup once and verify its manifest.
9. Release the two distributor links on the public website, which is on Vercel at this point, as its own small change (both navigations), checked on a Vercel preview first. Signed out, at desktop and 375 px, check that each opens the right portal page, that the portal's links back reach real pages, and that Where To Buy still works; compare the screens named in DES-05 with the live website at the same sizes. The lead developer watches the first authorised real order through every step, including its PDF and each email. No test orders are created in production.
10. Restore drill, part two, within 7 days of the first real receipt and then every three months: back up the files, restore the database and files together into a separate project with email off and only the lead developer allowed in; compare row counts and file hashes; check that owner and admin access rules hold; follow "Bringing the service back" (§8) as far as the smoke check; compare owner-only history with the notices received. Record the result, then delete the project. Until this passes, the evidence is the local rehearsal (§13 stage 6).

The website's move to Cloudflare (§11.4) is a separate release, done later, not on launch day (**Decision**).

| Configuration | Where | Local | Production | If missing |
|---|---|---|---|---|
| `VITE_GOOGLE_ENABLED` | Worker build variable | `.env` | `true` once the Google gate is met | Google button hidden |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (the project's **publishable** key) | Worker build variables | `.env` | project values | build fails: `vite.config.ts` stops unless both are present. In Workers Builds (its `WORKERS_CI` variable is set) the first must be `https`; elsewhere it must be localhost or 127.0.0.1 |
| `APP_ENV`, `EMAIL_MODE` | function secrets | `local`, `log` | `production`, `send` | job marked failed |
| `RESEND_API_KEY` | function secret | not used | set | job marked failed |
| `PORTAL_URL`, `ADMIN_URL` | function secrets | localhost | site addresses | job marked failed |
| `WEBHOOK_SECRET` | function secret **and** Vault | seed value | random value | function refuses; job or invoice shows as not ready |
| Function addresses | Vault | local address | project address | job shows as unsent |
| Server key: `SUPABASE_SECRET_KEYS` (the legacy service-role key is not used) | given to Edge Functions by Supabase | same | same | function fails |
| Lead developer's server key and backup encryption key | password manager; second copy offline; never in the repo, shell history or a Worker | not used | used only by `backup` and `restore:files` | script stops |
| Management token (read-only if Supabase offers it), CLI login, database password | password manager | not used | `check:auth`, `db push` | command stops |
| `RESEND_BASE_URL` | function secret | the stand-in | never set | Resend's own address |
| Auth: SMTP, site URL (the portal), redirect list (both sites, no localhost), email confirmation on, 12-character passwords, current password required, recent sign-in required, rate limits, TOTP on, secure email change on, manual linking on, 1-hour links | `config.toml` / dashboard | local | recorded values | `npm run check:auth` reads the project's settings through Supabase's management API, and the triggers, policies, grants and buckets (§8), compares them with the recorded values and fails on any difference. It runs in the smoke check, every release and the quarterly drill |
| `EMAIL_FROM` | function secret | local value | a sending address on the verified domain | job marked failed |
| `private.owner_contact` | database, by its owner | seed | lead developer | owner-only functions refuse |
| Google OAuth client | Auth provider | optional | set | see the Google gate |
| Bank account lock | database, by its owner (§5.5) | seed | lead developer | ordering paused |

**Releases after launch.** Only the lead developer releases. **Workers Builds deploys the `release` branch, not `main`**, with non-production branch builds off, so merging to `main` deploys nothing. `release` is restricted to them, and only ever fast-forwarded from `main`.

1. Apply the pending migrations to a local database built from the **live** migration set and filled by the journey test, then run the §12 checks against both the live and new app code.
2. From a separate release checkout, the only one linked to production, print the linked project and confirm it. Never run `supabase db reset` there.
3. Run the file backup and record its time and the time of the latest database backup. Do not continue without both.
4. `supabase db push`. Migrations only add, so the live apps keep working; a removal waits for a later release after both apps stop using it. Migrations are the only way the schema changes (CLAUDE.md).
5. Deploy each changed Edge Function. Functions accept the previous job and request shapes. Check with `send_test_notification`.
6. Move `release` to the tested commit, which builds and deploys.
7. Success means `/version.json` (written by the build) shows that commit on each site (every move of `release` rebuilds both) and the smoke check passes. A failed watch or build on one site is a failed release.
8. **If it fails:** redeploy the previous commit's Edge Functions, and roll the Worker back in Cloudflare (it does not touch the database), then move `release` to a commit that restores the last good code, so a later build does not bring the bad one back. Fix a bad migration with a new forward migration. Restoring a backup is the last resort, because it loses later records.

Workers Builds settings (root directory: repository root; `wrangler` is a pinned dev dependency):

| Worker | Build command | Deploy command |
|---|---|---|
| `charis-portal` | `npm ci && npm run lint && npm run typecheck && npm run build -w apps/portal` | `npx wrangler deploy --config apps/portal/wrangler.jsonc` |
| `charis-admin` | `npm ci && npm run lint && npm run typecheck && npm run build -w apps/admin` | `npx wrangler deploy --config apps/admin/wrangler.jsonc` |

One `package-lock.json` is committed, versions are pinned, and `.node-version` fixes Node for local and Workers Builds.

**When something breaks.** A free external uptime check emails the uptime owner and cover about the portal and Supabase's Auth health address. The admin site is behind Access, so staff use is its check. **Every day orders are open, the email owner opens the admin home** and clears or passes on applications, payments under review, needs attention and overdue deliveries; each queue shows the age of its oldest item and highlights anything older than 24 hours. They also look at the unsent count, invoices not ready, and Resend's failed and bounced list (which also covers sign-up email), weekends included when orders are open, with cover named when there is somebody. A scheduled alert is deliberately left out. Workers Builds failure emails go to the lead developer.

| Failure | What people see | Found by | What to do |
|---|---|---|---|
| Site down or bad build | error or blank page | uptime check, build email | roll back the Worker |
| Supabase down | sign-in and data fail | uptime check | check its status page; treat no payment as confirmed by phone; resume when back |
| Email down, or sign-up email not arriving | unsent count; Resend's list | email owner, daily | phone the distributor if urgent; resend later |
| Webhook stopped | unsent jobs and invoices not ready both grow | email owner, daily | check the Vault values and function logs; resend and retry |
| `invoice-pdf` failing | "Preparing your invoice" stays | email owner, daily; distributors | Retry; redeploy the last good function |
| `get-receipt` failing | receipt will not open | admins | accept nothing on an unseen receipt; redeploy the last good function |
| Bank account not ready | "Ordering is paused"; admin warning | admins | admin enters the approved account, or the lead developer sets the lock |
| Upload fails | error beside the file; order unchanged | distributor | retry; nothing was submitted |
| Admin unreachable (Access) | Access error | admins | lead developer checks the Access policy; the portal is unaffected |

**Rotating a leaked key.** Make the new one, set it where the configuration table says (Supabase supplies its own server key to functions, so redeploy them; change the backup machine's copy), check with a test notification, a receipt and an invoice, then delete the old one. After a server key leak, also review recent history and the bank lock.

**Secrets:** only the `VITE_` values go in either app (public by design). Everything else in the table lives in function secrets or Vault. Local values come from git-ignored `.env` files.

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
- **Supabase production on the Pro plan (from $25/month).** Free projects pause after a week of inactivity and have no automatic backups, and the PRD requires "verified backup and restoration" (§11). Pro includes daily database backups with 7-day retention; stored receipts and invoices are not in them (§8). With no cloud staging project, that's the only regular Supabase cost, apart from a short-lived second project at each restore drill; the restore drill's project is deleted afterwards.
- Resend: free tier covers early volume; a verified sending domain (`foodsfromcharis.com`, DNS records added in Cloudflare) is required.
- Vercel: none once the website has moved.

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

The website (`charis-foods/charis-website`) is a static Create React App site. It has no Vercel server functions; the contact form posts to Web3Forms, an outside service, so it works on any host. Apart from the two links (§11.1 step 9), the site's code changes only as step 2 says. This is a separate release from the portal launch.

1. **Add `wrangler.jsonc`** to the `charis-website` repo. Vercel ignores it, so the live site is unaffected:

   ```jsonc
   {
     "name": "charis-website",
     "compatibility_date": "2026-11-30",
     "assets": {
       "directory": "./build",
       "not_found_handling": "single-page-application"
     }
   }
   ```

   The repo has both `yarn.lock` and `package-lock.json`; keep one (npm, to match this repo) so the build uses the same dependency versions every time.
2. **Make the build ready for Workers**, in a change released on Vercel first: delete `public/_redirects` (Cloudflare applies its `/* /index.html 200` even to scripts and styles, so pages would not load; Vercel uses `vercel.json`, so check a Vercel preview), and remove the unused imports, because Cloudflare sets `CI=true` and Create React App then fails on warnings. `npm ci && CI=true npm run build` must pass.
3. **Create a Cloudflare Worker `charis-website`** connected to the repo with Workers Builds (build command `npm ci && npm run build`).
4. **Test on its `workers.dev` address**: reload `/product/oats` directly and confirm its script and stylesheet come back as themselves with the right content types; every page, product pages, the contact form (send a real test message), and a direct link to a deep page such as `/about` to check the page-refresh routing.
5. **After the DNS move (§11.3)**, attach `foodsfromcharis.com` and `www.foodsfromcharis.com` as Custom Domains on the Worker. Cloudflare refuses a Custom Domain where a CNAME exists, and `www` is a CNAME to Vercel today, so first write down every Vercel record (the bare domain's A/AAAA and `www`'s CNAME), then delete them and attach straight away. Add a Cloudflare redirect rule (301, keeping path and query) to make `www` redirect to the bare domain, or the other way round, to match what the site does today (check before the move).
6. **Check** the live site on desktop and phone, deep links, the links into the portal, and that the contact form still delivers. **Undo:** remove the Custom Domains and put the recorded Vercel records back. Keep the Vercel project working for at least 14 days.
7. **After 14 days without a problem,** remove the domain from the Vercel project, and cancel or downgrade the Vercel plan. Remove `vercel.json` from the repo once Vercel is no longer used.

Steps 1, 3 and 4 do not affect the live site; step 2 is an ordinary Vercel release.

---

## 12. Testing strategy

All tests run locally against the Supabase CLI stack. The one exception is the manual hosted proof in §13: a disposable project, made-up identities, its own script that no test runner includes, the result recorded and the project deleted. Every Node, Playwright and pgTAP runner exits before its first call unless the Supabase address and database host are localhost or 127.0.0.1. The backup key is never in the test environment. Every check is **planned** until it has been run and its result recorded.

| Layer | Tool | What it proves |
|---|---|---|
| Database | pgTAP (`supabase/tests`) | The rules that protect money and data, below |
| Concurrency | Node test with separate database connections | Real parallel calls, below |
| Auth integration | Node tests against the local Supabase Auth service | Everything marked (Auth) below: real sign-up, links, passwords, second factor, bans, tokens |
| Journeys | Playwright, explicitly headless | **Portal** at 375 px and desktop: register → pending (no prices) → approved → order → invoice PDF → pay instructions → upload → flagged → resubmit → delivery date; declined; closed; password reset (valid, expired, reused link); cart kept across sign-ins; copy buttons; a signed-out order link returns to the order after sign-in. **Admin**: each sign-in state in §5.4, including a stack with no admins, lost device and returning admin; approve; accept; flag; reopen; reconcile; cancel; close as refunded; reopen; revised invoice; schedule; reschedule; complete; corrections; resend, including a sent email; confirm fields start empty; double-click Accept shows "Already confirmed". **Interrupted (375 px):** double-click Place order and Submit; connection lost between two uploads, then resume; the reply to `place_order` and to `submit_payment` lost after commit, then a refresh: the result is found and shown, with one order or submission; the same when the call never arrived, where nothing is sent until a new press; a failed call never shows success; other entries kept after an error. **Full journey** (PRD §13) across both apps, which also asserts that the PDF becomes ready with no Retry and that each event's email job reaches `sent` in `log` mode through the real trigger |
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
- **Payments:** one kobo under and over refused, equal accepted; two credits; sum not equal; one transfer on two invoices without and with acknowledgement; a third order using it meanwhile; changed case, spaces and punctuation; same reference twice; no reference; a similar unreferenced credit, with and without the acknowledgement, for `confirm_payment`, `reconcile_payment` and `correct_confirmation`; credit date tomorrow in Lagos and 30 days back (the clock still starts now); `bank_checked` false; a new receipt since the screen loaded; `confirmed_at` cannot change; correct; void, then use the credit on the right order; void refused after delivery (AC-06.2–06.9, AC-07.1–07.5).
- **Closing:** each status and category; one receipt, then a second, for a closed order (status, download, revised invoice, wording and totals all stay closed); both emails sent; reinstate; refund from each allowed status, refused with nothing received or above it, final, counted once even after closing again, its credits not reusable without acknowledgement, its receipt not reinstatable; refund, receipt, "Close again"; cancel, receipt, close again, reinstate; reopen to each earlier status, and refused after a receipt or when the earlier state was itself closed; the closing email after reopening and reinstating; totals move.
- **Part payments:** received and pending shown, updated, accepted with all credits; only the pending amount copyable; each category with every allowed and refused pair of amounts; revised invoice and account while pending; its PDF shows received, pending and the right amount due; different total (equal, above the original, below received, missing reason, each category; raised again after a mistype) with the resulting category, screen, PDF and email; acceptance against the old version refused; void refused once delivered; reopen then void; schedule, void (clock and dates cleared), accept (new clock and earliest date), schedule again; agreed lower total from review with no request for the difference; the true delivery date before a replacement confirmation.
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
- **Recovery:** a replacement order reported with the earlier payment date; `managed-schema.sql` missing, or a bucket made public, makes `check:auth` fail; bank lock set wrong and back, then "Tell distributors they can pay".
- **Email change (Auth):** begin, fail, close, reopen, then the old mailbox's "Forgot password" is refused; a factor added before it does not block the new address; a sign-in code held across closing and reopening fails; after it, the old password, a session from before, a session made between the steps, a linked Google account, an unused PKCE recovery code held across the change and the old mailbox's "Forgot password" all fail; the new address works; each step failing leaves the login banned and Retry finishes it; an email in use, an admin's login and a missing tick are refused; all three emails sent.
- **Terms:** a retired or unknown version refused, the previous one accepted until retired; an internal event never in `my_order_events`.
- **Dates:** 23:59:59 and 00:00 Lagos, including a month end; the day before and the earliest date; a past date; delivered before confirmation, before the earliest date, today and tomorrow; lead time changed after confirmation; overdue (AC-08.1–08.8, AC-09.2–09.3).
- **Completed orders:** gone from delivery queues, still searchable, invoice and receipts still open (AC-09.5, AC-09.6).
- **Email:** each Vault value missing leaves the event saved and the job pending; every condition in §9, including invoice ready, then receipt, then `not_paid`, then Resend; a fully received invoice then flagged short (out of date, account hidden, revised); flag, then receipt, then Resend, and amounts updated, then a new total, then Resend; Resend of each template after a cancellation and after a refund sends only the closing email; a corrected recipient; resend twice gives one replacement (NOT-01–03).
- **Totals:** DASH-06 across a Lagos month boundary, after a void, a cancellation and a reinstatement.

**Concurrency checks:** `place_order` (same and different keys), `submit_payment`, `submit_payment` against `cancel_order`, `confirm_payment` on one order, one reference on two orders, two unreferenced credits on two orders, one of each, a stale confirm after a void, `reschedule_delivery`, `complete_order`, bank lock against `place_order` and against each invoice function, `reopen_order` against `submit_payment`, `close_refunded` against `schedule_delivery` and `complete_order`, `void_confirmation` against `schedule_delivery`, each invoice function against `confirm_payment`, approve against decline, `register_distributor` twice, `place_order` against `close_distributor`, `confirm_payment` against `remove_admin`, two email changes, one unreferenced credit used in part on two orders, two resends, two removals of the last admins. **Proof:** connection A runs the call and holds its transaction; B must wait; A commits; B must get the stated refusal or original result. Each is then repeated 20 times in parallel as a soak test.

---

## 13. Build order

Each stage delivers the portal and admin screens that go with it, so the stage can be tested end to end.

| Stage | Database and functions | Portal | Admin | PRD |
|---|---|---|---|---|
| 1. Foundation | Local Supabase stack, grants, `distributors` and its reviews/events, `admins` with `aal2` helper and owner-only functions, `locations`, `settings` (row and recipients), `settings_history`, `terms_versions`, owner notices, `managed-schema.sql`, password-clearing trigger, account functions, `notification_jobs`, `admin_notifications`, webhook, `send-notifications`, seed | Monorepo, shared styles, header/footer, sign-in (email; Google once the OAuth client exists), register, complete profile, pending and declined screens, terms, profile, password reset | Sign-in with second factor, layout, applications, distributors with login email change, admins, notifications and resend | FR-01, §9 |
| 2. Catalogue and settings | products, variants, prices, restrictions, zones, remaining settings, bank lock | Product catalogue, with and without prices | Settings screens, bank account, change history | FR-02, §10 |
| 3. Cart, checkout and invoice | PDF sample first; carts, `quote_cart`, `place_order`, orders, invoices, `invoice-pdf`, `my_payment_instructions`, `issue_revised_invoice`, `issue_reduced_invoice`, `notify_can_pay`, `cancel_order` and `reopen_order` (awaiting payment), order events, staff notes, customer views | Cart, checkout review, dashboard, orders, invoice and PDF | Order search, detail and timeline, cancel, revised invoice, placed and cancelled totals | FR-03, FR-04 |
| 4. Payments | receipts bucket, `get-receipt`, submissions, reviews, confirmations and their functions (void before delivery exists); cancelling and reinstating with receipts; `close_refunded` (before scheduling exists) | "I have paid", payment status, resubmit | Queues, review, reconcile, correct, void, confirmed total | FR-05–07, DASH-06 |
| 5. Delivery | schedules, completions and their functions; the delivery parts of void and refund closing; overdue | Delivery date on dashboard and order | Schedule, reschedule, complete, reopen, delivery queues | FR-08, FR-09, §8 |
| 6. Hardening (local) | all §12 checks recorded; backup, restore and bringing the service back proved (§8) | mobile and accessibility pass; production build checked with `wrangler dev` | phone pass for queues and review | §11, §13 |
| 7. Launch | §11.1 | deploy | deploy, Cloudflare Access | §11.1 |

The trigger and functions that write to the `auth` schema are proved first, in stage 1, on the local stack and on a throwaway hosted project with no real data. `change-login-email`, `check:auth` and the whole chain from an invoice row through the webhook, Vault and `invoice-pdf` (₦ and Nunito included) to a ready PDF, and `get-receipt`, are proved there too, with made-up data. The full chain is run again there at the end of stage 4.

---

## 14. Decisions

**Decided by the project owner, 30 November 2026:**

| Decision | Where |
|---|---|
| Asking for a receipt and asking for money are separate choices | §4.1, §6.1 |
| Actions with lasting effect are confirmed first | §4.2 |
| Withdrawing an accepted payment clears the clock; a later acceptance starts a new one | §7 |
| Issued invoice PDFs keep the buyer's details after a data removal | §7 |
| An order that needs another address is settled by Charis by phone with a staff note; the issued invoice does not change | §6 |
| Emails never contain account details; they link to the portal | §9 |
| A mistake in a recorded refund is put right in a staff note | §6.2 |
| The first real order is watched; no test order is created in production | §11.1 |
| Distributors are approved before ordering; Google as well as email sign-up | §5.1 |
| Prices are hidden until approval; declined applicants see only the reason | §5.1, §5.3 |
| Closing an account stops sign-in; it can be reopened | §5.1 |
| One staff role, admin; no split | §5.2 |
| The lead developer adds and recovers admins; no invite feature | §5.4 |
| The bank account is locked in the database by the lead developer; admins can only match it | §5.5 |
| Revised invoices are issued by hand, per order | §5.5 |
| A stored PDF invoice exists before a distributor can pay | §4.6 |
| Narration carries dealer reference and invoice number | §4.6 |
| Admins decide wrong amounts and shared transfers; the app records it. The accepted amount always equals the current invoice | §7.4 |
| A bank reference is required, unless an admin reconciles by hand | §7.4 |
| Corrections to payments and deliveries by any admin, with a reason. Nothing is delivered unpaid: a payment cannot be voided after delivery | §6.2, §7 |
| Admins may close an unpaid order; with a receipt, only after flagging it with nothing received | §6.2 |
| Part payments: the admin records received and pending, and the distributor is asked only for the pending amount | §4.1, §6.2 |
| Refunds are made by hand first, then recorded with the amount; a refund is final | §6.2 |
| Resending an email for a closed or refunded order sends the closing email | §9 |
| Admins may change a distributor's lost login email after confirming them by calling the number on file | §5.1 |
| A closed account and a wrong password show the same message | §4.1 |
| Personal data is removed by hand on request, from a checklist; order and payment records stay | §7 |
| Charis does not accept less than the invoice. As a one-off, a new invoice with a lower total and the reason replaces the old one. A mistyped total can be raised again, never above the original | §7.4 |
| An account closed before a receipt arrived is reopened briefly to receive it | §5.1 |
| The restore proof is done by the lead developer from the written steps; no independent check | §8 |
| The lead developer and project owner are one person; nobody else receives notices or is a backup yet; the remaining risk is accepted | §5.4, §11.1 |
| Admin is a separate app; Cloudflare hosting, DNS and Access | §2, §5.4 |
| An admin may reopen an order closed by mistake, if no receipt has arrived since | §6.2 |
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
| A receipt for a cancelled order goes to needs attention and can be reinstated | §6.2 |
| Receipts: PDF, JPG or PNG, up to three files, 10 MB each. iPhone HEIC photos are refused with a message | §4.5 |
| An issued order is never edited; it is closed and a new one placed (PRD §4.2) | §6 |
| Files are backed up weekly and before every migration | §8 |
| The website moves to Cloudflare later, separately | §11.4 |
| The status tints in DESIGN.md are approved extensions (DES-03) | DESIGN.md |
| Lead time is 7 **calendar** days; an admin can raise it, never below 7 | §7.1 |
| "Ready for delivery" means "Payment confirmed and delivery date set". It does not say goods are packed or dispatched | status labels |
| Products are sold by the carton by default. Minimum and step are whole numbers, set per variant by an admin | §6.1 |
| Prices are per ordering unit, entered by an admin. A variant without one cannot be sold | §6.1 |
| Delivery is one flat charge per order, set per state, with an optional city charge that replaces it. A place without a charge cannot be ordered to | §7.3 |
| Yoghurt is not sold in the portal in this release | catalogue |
| Terms and privacy notice start from `docs/TERMS.md`, version `2026-11-30-draft` | §5.1 |

**Facts only Charis can supply before launch** (no figure is assumed anywhere): the actual prices, minimums and steps; the delivery charges and which places are covered; the legal name, RC number, address, phone and email; the bank account; the refund policy and how long personal data is kept (`docs/TERMS.md`); the names in the §11.1 gates; and Charis's approval of the terms text.
