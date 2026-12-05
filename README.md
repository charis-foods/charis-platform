# Charis Platform

The ordering system for Charis Foods distributors in Nigeria, and the public website: three web apps and one Supabase database.

| App | For | Local address |
|---|---|---|
| Distributor portal (`apps/portal`) | Distributors: apply, order, get an invoice, send a receipt, follow delivery | http://localhost:5173 |
| Staff admin (`apps/admin`) | Charis staff: approve distributors, check payments, schedule and record deliveries | http://localhost:5174 |
| Public website (`apps/website`) | Everyone: the Charis home, about, contact and product pages, and Where To Buy | http://localhost:5175 |

Payment is by bank transfer outside the site. A receipt is not proof of payment: an order is paid only when staff confirm the money in Charis's bank account.

## Status

The ordering journey works locally, including staff sign-in with a second code and the lead developer's functions that add and remove staff. It is **not ready for real customers**: Google sign-in and everything hosted are still to do. See [docs/BUILD-PLAN.md](docs/BUILD-PLAN.md).

## What you need

- Node 22 (the exact version is in `.node-version`)
- Docker Desktop, running

The Supabase CLI and every other tool are installed by npm.

## Set up

1. Install the packages, and the browsers the tests use:

   ```
   npm ci
   npx playwright install chromium webkit
   ```

2. Create your local settings:

   ```
   cp .env.local.example .env.local
   ```

   | Name | Local value |
   |---|---|
   | `VITE_SUPABASE_URL` | `http://127.0.0.1:54321` |
   | `VITE_SUPABASE_ANON_KEY` | the publishable key, filled in at step 4 |
   | `VITE_GOOGLE_ENABLED` | `false` |
   | `APP_ENV` | `local` |
   | `EMAIL_MODE` | `log` (nothing is really sent) |
   | `PORTAL_URL` | `http://localhost:5173` |
   | `ADMIN_URL` | `http://localhost:5174` |
   | `EMAIL_FROM` | `portal@example.test` |
   | `WEBHOOK_SECRET` | any random value of 24 or more letters, digits, `-` or `_` |
   | `TEST_STAFF_PASSWORD` | 12 to 72 letters, digits, `-` or `_` |
   | `TEST_DISTRIBUTOR_PASSWORD` | 12 to 72 letters, digits, `-` or `_` |

3. Start the database and fill it with test data:

   ```
   npm run db:start
   npm run db:reset
   ```

4. Copy the publishable key (it starts `sb_publishable_`) from `npm run db:status` into `VITE_SUPABASE_ANON_KEY`.

## Run

```
npm run db:start
npm run dev
```

`npm run dev` starts all three apps together; stop them all with Ctrl-C:

| App | Address |
|---|---|
| Public website | http://localhost:5175 |
| Distributor portal | http://localhost:5173 |
| Staff admin | http://localhost:5174 |

Running locally, the apps link to each other: the website's "Become a distributor" opens the local portal, and the portal's and admin's links to the website open the local website. Built apps (`npm run build`, the tests and production) keep the real `foodsfromcharis.com` addresses. To run one app on its own, use `npm run dev:website`, `npm run dev:portal` or `npm run dev:admin`. Its links to the other apps then lead nowhere, because those apps are not running; use `npm run dev` to follow links between them.

Supabase Studio is at http://127.0.0.1:54323, and sign-up and password emails arrive at http://127.0.0.1:54324. To see the other emails:

```
docker logs -f --since 10m supabase_edge_runtime_charis
```

### Test logins

| Email | Password |
|---|---|
| `staff@example.test`, `staff-two@example.test` | `TEST_STAFF_PASSWORD` in your `.env.local` |
| `approved@example.test`, `pending@example.test`, `declined@example.test`, `closed@example.test` (cannot sign in) | `TEST_DISTRIBUTOR_PASSWORD` in your `.env.local` |

Staff also need a second code. `npm run staff:code` prints the current code for `staff@example.test` (add another email after `--` for `staff-two@example.test`); each code lasts 30 seconds.

The 11 Where To Buy shops are loaded as drafts, so the website's Where To Buy page is empty until staff publish some in the admin's Outlets section.

Use `npm run db:start` and `npm run db:reset`, not the plain Supabase commands, or the passwords and webhook secret are not set.

**`npm run db:reset` deletes everything in your local database.**

## Test

Run the suites one at a time, because they share one local database.

| Command | What it checks |
|---|---|
| `npm run typecheck`, `npm run lint` | Types and code rules |
| `npm run test:shared` | Money, dates, wording and env files |
| `npm run test:db` | Database rules, on a freshly reset database |
| `npm run test:auth` | Sign-in, registration and two people acting at once |
| `npm run test:functions` | Emails, invoice PDFs and receipts |
| `npm run test:e2e` | Both apps in real browsers, headless: desktop, phone and Safari's engine |

[tests/README.md](tests/README.md) shows which test covers each requirement.

## Where things are

| Folder | Holds |
|---|---|
| `apps/portal`, `apps/admin`, `apps/website` | The three apps. They never import from each other, and the website's source uses no shared code |
| `packages/shared` | Styles, components and helpers both apps use |
| `supabase/migrations` | The whole database: tables, access rules and functions |
| `supabase/functions` | Emails, invoice PDFs and receipt viewing |
| `supabase/tests`, `tests` | The tests |
| `scripts` | Sets the local passwords and webhook secret |
| `docs` | Requirements, architecture, design, mockups and build plan |

## Rules that matter

- Build and test on the local database only. Never point local work or tests at production.
- Never commit `.env.local` or any secret. Production values live in Cloudflare and Supabase; `.env.production.example` lists their names.
- Change the database only through migrations.
- Orders, payments and deliveries change only through database functions, which check who is asking.

## Read next

- [docs/PRD.md](docs/PRD.md): what it must do
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how it works, and how it will go live
- [docs/DESIGN.md](docs/DESIGN.md): how it must look
- [docs/mockups/README.md](docs/mockups/README.md): the agreed screens
