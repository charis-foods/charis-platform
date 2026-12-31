# Charis mockups

Every agreed screen for every app, in one folder (owner, 7 December 2026: one source of truth). Each area's folder is a snapshot of its design canvas, with its own `canvas.json`, pictures and README; open the `.dc.html` files in the canvas, not as plain web pages. Where a mockup differs from `docs/PRD.md` or `docs/DESIGN.md`, those win; the mockups win on layout.

| Area | Folder | Website screens | Distributor portal screens | Staff admin screens |
|---|---|---|---|---|
| Core: distributor ordering and the staff admin | `distributor/`, `admin/`, `overview/` | None | Main (flow overview), Header, Footer (`overview/`, the shared header and footer); AccountStates, Cart, CompleteProfile, Dashboard, GoogleComplete, Invoice, MobileCheckout, MobileInvoice, MobileStatus, MobileUpload, OrderDetail, Orders, PendingApproval, PhoneAccountStates, PhoneCart, PhoneCompleteProfile, PhoneDashboard, PhoneInvoice, PhoneOrderDetail, PhoneProducts, PhoneProfile, PhoneRegister, PhoneSignIn, Products, Profile, Register, SignIn, SubmitPayment, Terms | AdminApprovals, AdminComplete, AdminDistributors, AdminNotifications, AdminOrder, AdminOrders, AdminQueues, AdminReconcile, AdminReview, AdminSchedule, AdminSettings, AdminSignIn, PhoneAdminOrders, PhoneAdminQueues, PhoneAdminReview, PhoneAdminSignIn |
| Part W: Where To Buy | `where-to-buy/` | Main (Where To Buy, desktop), PhoneResults, States | None | AdminForm, AdminHistory, AdminOutlets, AdminPhone, AdminTowns |
| Part S: Supermarkets and distributor earnings | `supermarkets/` | None | PortalPayouts, PortalPhone, PortalSupermarkets | Main (New order), AdminAccount, AdminAccountForm, AdminAccounts, AdminDistributor, AdminOrder, AdminOrders, AdminOwed, AdminPayout, AdminPayouts, AdminPhoneOrder, AdminPrices |
| Part F: For distributors, For supermarkets and Ask Charis | `for-pages/` | Main (For distributors, desktop), AskCharis, AskCharisPhone, AskCharisStates, AskPanel, DistributorsPhone, Supermarkets, SupermarketsPhone, WhereToBuy | None | AdminAnswerEdit, AdminAnswers, AdminUnanswered |
| Part R: Business records | `business-records/` | None | None | Main (Monthly report), Categories, Entries, EntryDetail, Loans, Months, PhoneLists, PhoneMore, PhoneRecord, RecordEntry, Reports, Salaries |
| Part B: Blog | `blog/` | Author, BlogHome, BlogHomePhone, Footer, Post, PostPhone, States | None | AdminPhone, AdminPostEdit, AdminPosts, AdminProfile, AdminPublish |
| Part H: Help in the admin and the portal | `help/` | None | PortalHelpPhone, YourQuestions | AdminHelpBox, AdminHelpAnswers, AdminHelpAnswerEdit, AdminHelpQuestions |
| Part P: Customer prices | `prices/` | None | None | ProductsList, ProductPage, Main (a distributor's Prices tab), ApproveWithPrices, SupermarketPricesPhone, ShopPrices, PriceChange, PriceHistory |

**Admin bar order (owner, 10 December 2026):** the admin boards draw the brown bar with Orders after Applications or further along; the bar is now Queues, Orders, Applications, then the rest (DESIGN §B3.1). The written design wins.

**Outlet and account screens (owner, 12 December 2026):** a supermarket is an outlet. The outlet edit board does not show the Buys from Charis panel, and the supermarket account boards still show the new-account form, Edit and Add branch, which are gone; DESIGN §W3.2 and §S2.4 describe the built screens, and the written design wins.

The rest of this page describes the core screens (`distributor/` and `admin/`); each area folder's README describes its own.

## Core: distributor portal and staff admin, mockups and flow

Saved on 30 November 2026 from the Claude Design canvas **"Charis Distributor Portal — Mockups & Flow"**:
https://claude.ai/artifact/2RWTeDx8f9CvaWMFSFeXhh

This folder is a snapshot of that canvas, so the agreed screens stay in the repo even if the canvas changes. The live canvas is the easiest way to view them: open it and press **Play** on any screen to click through the flow.

All names, prices, quantities, dates and bank details in the mockups are **examples**, and `[square brackets]` mark facts Charis still has to supply. There is no tax or discount in this release. Decisions are in `ARCHITECTURE.md` §14.

### Decisions shown in the mockups

These came up while designing. `CLAUDE.md` and `ARCHITECTURE.md` record them where they affect the build:

- **Charis approves new distributors before they can order.** Applicants get their dealer reference straight away and can browse products without prices, but checkout stays closed until a staff member approves them. Staff can decline with a reason the applicant sees.
- **Google sign-up and sign-in**, as well as email and password (Supabase Auth). Google users finish a short business-details form and don't need a password. Email users can connect Google later from their profile.
- **A sign-in page**, with "forgot password" (the reset link lasts 1 hour) and a wrong-password error.
- **A profile page**, covering business details, the delivery address (changes apply to new orders only), password, Google sign-in and sign out.
- **Every page is responsive.** Under 650px the header becomes a menu button, forms go to one column, the order steps stack, and wide tables scroll inside their box. Up to 1024px, the grids use 2–3 columns.

### Redrawn on 30 November 2026

Every screen was redrawn to match `ARCHITECTURE.md` v16 and its decisions. Screens with several conditions have a **state** tweak. Only DESIGN.md colours and corner sizes are used. Values in square brackets are facts Charis still has to supply.

### Admin vs distributor

The two areas are deliberately distinct, both in how they look and in how they're built.

| | Distributor portal | Admin (Charis staff) |
|---|---|---|
| Who | Approved distributors (applicants see products without prices) | Admins |
| Header | White bar, Charis logo, "Distributor portal" badge, Cart button | Yellow "CHARIS STAFF AREA" strip, brown bar with white links, "Staff admin" badge |
| Pages | Cream and white, roomy cards, one clear next step | Grey work surface, white panels, denser tables and filters |
| Routes (real app) | `/`, `/products`, `/cart`, `/orders`, `/orders/:id`, `/profile`, `/sign-in`, `/register` | Separate app at `admin.foodsfromcharis.com` (see `ARCHITECTURE.md` §4.2) |
| Access | Row-level security: own records only | Role stored in the database and checked in RLS and every function, not just hidden in the UI |

On the canvas, the screens are split into three pages: **Overview & shared**, **Distributor** and **Admin (Charis staff)**.

### TypeScript

The portal itself is built in **TypeScript** (React + Vite, `.tsx` files), as set in `CLAUDE.md`. The small bits of logic inside these `.dc.html` mockups are plain JavaScript only because the Claude Design canvas runs that format. They're design references, not app code, and none of them will be copied into `src/`.

### Screens

| File | Screen |
|---|---|
| **Overview & shared** | |
| `Main.dc.html` | Flow overview, order status lifecycle, links to every screen |
| **Distributor** | |
| `SignIn.dc.html` | Sign in (email or Google); has a "state" setting for wrong password / reset password |
| `Register.dc.html` | Become a distributor (apply) |
| `GoogleComplete.dc.html` | Finish application after Google sign-up |
| `PendingApproval.dc.html` | Application under review (waiting for Charis approval) |
| `Dashboard.dc.html` | Distributor dashboard: next action for each order |
| `Products.dc.html` | Product catalogue |
| `Cart.dc.html` | Cart and checkout review |
| `Invoice.dc.html` | Invoice and bank payment instructions |
| `SubmitPayment.dc.html` | "I have paid": receipt upload |
| `CompleteProfile.dc.html` | After the email link: details, password, terms |
| `Terms.dc.html` | Terms and privacy notice |
| `AccountStates.dc.html` | Check email, new password, expired link, declined, admin account |
| `OrderDetail.dc.html` | Order status and timeline; has a "status" setting for each order state |
| `Orders.dc.html` | Order history |
| `Profile.dc.html` | Distributor profile |
| `MobileCheckout.dc.html`, `MobileInvoice.dc.html`, `MobileUpload.dc.html`, `MobileStatus.dc.html` | Screens designed specifically for phones |
| **Admin (Charis staff)** | |
| `AdminApprovals.dc.html` | Admin: approve or decline distributor applications |
| `AdminQueues.dc.html` | Admin: dashboard queues |
| `AdminReview.dc.html` | Admin: review and confirm payment, or request correction |
| `AdminSchedule.dc.html` | Admin: schedule delivery (earliest allowed date) |
| `AdminComplete.dc.html` | Admin: record delivery, audit timeline |
| `AdminSignIn.dc.html` | Admin: password, second code, waiting, no access |
| `AdminReconcile.dc.html` | Admin: accept a payment with no bank reference |
| `AdminOrders.dc.html` | Admin: search every order |
| `AdminOrder.dc.html` | Admin: one order; revise, cancel, refund, reopen, correct, void |
| `AdminDistributors.dc.html` | Admin: distributors; close or reopen an account |
| `AdminNotifications.dc.html` | Admin: alerts, emails, resend |
| `AdminSettings.dc.html` | Admin: bank account, prices, zones, contacts, admins, history |
| **Shared** | |
| `Header.dc.html`, `Footer.dc.html` | Shared header (distributor / admin / signed-out) and footer |
| `Phone*.dc.html` | Desktop pages shown at 390px phone width (`PhoneAdmin*` are admin) |
| `canvas.json` | Where each screen sits on the canvas, plus the notes |

### Prices (`prices/`), Part P

Customer prices (Phase 8): `ProductsList`, `ProductPage`, `Main` (a distributor's Prices tab), `ApproveWithPrices`, `SupermarketPricesPhone`, `ShopPrices`, `PriceChange` (saving changed prices with one reason) and `PriceHistory`. Their logo is `/_blob/bbf0da8f3304d55729e298fc7b5c53cb`, the same Charis logo as `assets/charis-logo.png`.

### Files and images

- The `.dc.html` files are Claude Design components. They render inside the Design canvas, not as plain web pages. Use them as the design reference when building the real React screens, together with `docs/DESIGN.md`.
- Images in the files point to the canvas's uploads (`/_blob/...`). The same images are in `assets/`:

| In the files | File in `assets/` |
|---|---|
| `/_blob/632c4a77f22ee7a85ab8b609c6bc0dc9` | `charis-logo.png` (taken from `brand/CharisLogo.svg`) |
| `/_blob/c93938f03221a9a70e8251fcb5b770f5` | `syrup1.png` |
| `/_blob/3786c677132af438a70e1a3051cdf847` | `oats1.png` |
| `/_blob/5e772a57ceeac325ccbd90dbe8ab0d76` | `multigrain1.png` |
| `/_blob/9a3ba002758af68e765fd74604ee6c32` | `wholemeal1.png` |
| `/_blob/19803761c899e5382cc12b8e3140e5d8` | `datesseed.png` |

The product photos are resized copies of the website's `src/assets/*.png`.
