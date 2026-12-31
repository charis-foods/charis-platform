# Charis Design Reference

The website values in sections 1 to 6 were verified from the source of the public website (`charis-foods/charis-website`, `src/**/*.css` and components) on 30 November 2026. **Everything the website does not have is an extension, and section 9 lists every one.** This is the DES-01 record required by the PRD (section 14.5). Both apps, the distributor portal and the staff admin, must use these values. Do not guess new ones; if something is missing, extend these rules and add it to section 9.

The website values were read at `charis-website` commit `8833272`. The screens follow `docs/mockups/` and `ARCHITECTURE.md` v16. **If they differ:** ARCHITECTURE wins on wording and behaviour, this file wins on colour, size and state, and the mockups win on layout. The mockups still draw some values this file replaces (for example `#E8F3E9`, 15px admin fields, gold upload border, underlined tabs, green or ticked reported amounts); do not copy those.

## How this document is organised

This is the one design reference for the whole Charis platform: the public website (`apps/website`), the distributor portal (`apps/portal`), the staff admin (`apps/admin`) and the one database. `docs/PRD.md` says what to build, `docs/ARCHITECTURE.md` how it is built, `docs/DESIGN.md` how it looks, and `docs/mockups/` holds the agreed screens. The work was first written phase by phase; on 7 December 2026 the phase documents were joined here, by area (owner).

| Sections | Area | Apps | Built as | Builds on |
|---|---|---|---|---|
| §1 to §9 (core) | The platform, distributor ordering and the staff admin | portal, admin, database | Phase 1 | |
| Part W | Where To Buy | website, admin | Phase 2 | core |
| Part S | Supermarkets and distributor earnings | admin, portal | Phase 3 | core; Part W (outlets become supermarket branches) |
| Part F | For distributors, For supermarkets and Ask Charis | website, admin | Phase 4 | core; Part W (Where To Buy's look and public functions) |
| Part R | Business records | admin | Phase 5 | core; Part S (supermarket payments and payouts, which the reports read) |
| Part B | Blog | website, admin | Phase 6 | core; Part F (text rules and the public-function pattern); Part W (the draft, publish and delete-draft pattern) |
| Part H | Help in the admin and the portal | admin, portal | Phase 7 | core; Part F (Ask Charis's matching and answer rules) |

A § number with no letter is a core section; §W5 is section 5 of Part W. Requirement numbers (FR, AC, DASH, NOT, DES) are unchanged and unique across the parts. Every core rule applies to every part, and the core wins on anything shared by several parts. **Which document wins:** for the core, `docs/ARCHITECTURE.md` wins on wording and behaviour, `docs/DESIGN.md` on colour, size and state (only its verified values are used), and the mockups on layout. Where a part states its own rule, that rule applies to its screens: in Part F the PRD wins on wording and behaviour; in Parts W, S and R the written design wins over the mockups where they differ; Part B's blog home follows §B2.1's owner decision over its mockup; in Part H the written design wins over the mockups.

## 1. Fonts

| Use | Font | Weights used on the site |
|---|---|---|
| Everything (headings, nav, body, cards, footer) | **Nunito** (Google Fonts) | 400 body, 600 nav/card titles, 700 headings, 900 hero titles |
| Contact form only (heading, inputs, submit) | **Inter** (Google Fonts) | 400, 500, 700 |

- The site loads Nunito (200–900 plus some italics) and Inter, Poppins and Quicksand from Google Fonts in `src/index.css`. Poppins and Quicksand are imported but **not used**, so don't load them in the portal.
- `body` falls back to the system font stack, but almost every element sets `font-family: "Nunito"`. **In both apps, set Nunito on `body`, and `font: inherit` on `button`, `input`, `select` and `textarea`.** Browsers give form controls their own font, so setting it on `body` alone is not enough.
- **Rule for both apps:** Nunito everywhere; do not load Inter. Load weights 400, 600, 700 and 900, served by the app itself, as font files in `packages/shared/assets`, not from a library: ARCHITECTURE lists no font library and CLAUDE.md allows none it does not list. Include the latin and latin-ext files, because the ₦ sign (U+20A6) is in latin-ext, and the font's licence file.

### Type scale (most used sizes)

| Token | Size | Weight | Where it's used on the site |
|---|---|---|---|
| display | 64px (96px on Contact page) | 900 / 700 | Hero product names, page headers |
| h1 | 48px | 700 | Contact form heading |
| h2 | 30px | 700 | Section titles, distributor names |
| h3 | 24px | 600–700 | Card titles, contact item names |
| lead | 18–20px | 400–500 (the apps use 400) | Sub-headers, form inputs |
| body | **16px** | 400 | Body text, nav, buttons, footer (the most common size) |
| small | 14px | 400–600 | Tablet nav, small labels |

### Sizes in the two apps (extension)

| Use | Portal | Admin | Phone (649px and below) |
|---|---|---|---|
| Page title (`h1`, 900) | 48px; 36px on narrow account and terms cards; 64px only on sign-in and register | 34px | 34px (dedicated phone screens 28-30px) |
| Section title (`h2`, 700) | 30px | 20-22px | 22-24px |
| Text in body copy | 16px; lead 18-20px | 16px | 16px |
| Field text | 16px | 16px | 16px |
| Field label | 14px, 700 | 14px, 700 | same |
| Table cells | 15px | 15px | same |
| Help text, errors, small labels | 14px | 14px | same |
| Badges and table headings | 13px | 13px | same |

Required fields on the distributor application (register, finish your application, Profile): a black `*` (`--text-strong`, 700) after the label, hidden from screen readers (the control carries `aria-required`), and one line "* Required" above the first field. Business or trading name has no `*` and the help "If you leave this blank, we use your contact name." (owner, 15 December 2026).

Field text is never below 16px, because iPhones zoom in on smaller fields. Some admin mockups draw 15px; use 16px.

## 2. Colours

| Token | Value | Role on the site |
|---|---|---|
| `--charis-yellow` | `#FFD336` | **Brand accent.** Scrollbar, icon circles, social icons, contact form panel, CTA icon dot |
| `--charis-yellow-tint` | `#FFD3362D` (yellow at ~18%) | Background behind small icons |
| `--charis-cream` | `#FFF6D6` | Mobile home background |
| `--charis-cream-soft` | `rgba(255, 246, 214, 0.3)` | Hero section background |
| `--charis-brown` | `#4D4637` | **Primary buttons** ("Get In Touch", hero and About CTAs) |
| `--charis-gold` | `#C99F0A` | Contact form submit button |
| `--charis-gold-line` | `#C6A42E` | Outlined search field border |
| `--text-strong` | `#2D2D2D` | Headings, nav links |
| `--text-body` | `#696666` | Body and secondary text |
| `--text-muted` | `#9A9A9A` | Card descriptions |
| `--text-navy` | `#091A24` | Contact page headings |
| `--surface` | `#FFFFFF` | Page background |
| `--surface-alt` | `#F8F8F8` | Footer background |
| `--border` | `#DCDCDC` | Card hover border |
| `--success` | `#2E7D32` | Form success message |
| `--error` | `#C62828` | Form error message |

### Contrast rules for both apps (PRD DES-08)
- **Don't put white text on `#FFD336`** (the site does this on social icons). It's unreadable. On yellow, use `#2D2D2D` or `#000`.
- `#9A9A9A` is too light for important text on white. Use `#696666` (or darker) for anything a distributor must read, such as amounts, statuses and instructions.
- Use `#4D4637` brown with white text for primary actions. This passes contrast comfortably.
- **Target:** WCAG AA, 4.5:1 for text and 3:1 for field borders, icons that carry meaning and focus rings. The borders of badges, panels and disabled controls are decorative: their text and icon carry the meaning.
- On yellow, text is `--text-strong` or black. Never `#696666` (3.96:1) or `#C62828` (3.91:1).
- `#DCDCDC` (1.37:1) and `#F0F0F0` are for decorative lines and cards only, never the only edge of a field.
- `#9A9A9A` (2.81:1) is never text a person must read, placeholders and disabled labels included.
- The success text on its tint is 4.54:1 (`#2E7D32` on `#E9F4EA`). The mockups use `#E8F3E9`, which is 4.4994:1 and just misses the target.

### Status styles

Every status is text, icon and colour. These are the only badge styles, in both apps, and they win over a mockup that differs. Order words come from PRD section 7 and ARCHITECTURE 4.1. An icon takes its badge's text colour unless the table says otherwise.

| Status | Background | Text | Border | Icon |
|---|---|---|---|---|
| Awaiting payment | `--surface-alt` | `--text-strong` | `--text-muted` | empty circle |
| Payment under review | `--charis-cream` | `--charis-brown` | `--charis-gold` | clock |
| Payment needs attention | `--error-tint` | `--error` | `--error` | circle with ! |
| Payment confirmed | `--success-tint` | `--success` | `--success` | tick |
| Ready for delivery | `--charis-brown` | white | `--charis-brown` | truck, yellow |
| Delivered / Done | `--success` | white | `--success` | tick |
| Overdue (beside Ready for delivery) | white | `--error` | `--error` | circle with ! |
| Cancelled; Cancelled and refunded | `--error-tint` | `--error` | `--error` | circle with × |

- **A receipt is not a confirmation.** While an order is under review nothing about its receipt is green: the badge, the message and the "Payment submitted" step all use the under review style. Needs attention and cancelled orders keep their own styles even when a receipt has arrived.
- **Balances** are text, not a status. "You still owe ₦X. Contact Charis." and "Charis owes you ₦X." are bold `--text-strong` in their own waiting panel directly below the order's panel, never inside a solid brown or green one, where they cannot be read. The order keeps its own badge. In the order list they are bold `--text-strong` text on white.
- **On the invoice screen** there are six words (ARCHITECTURE 4.6): "Unpaid" uses the awaiting payment style; "Receipt received, under review" the under review style; "Payment needs attention", "Payment confirmed", "Cancelled" and "Cancelled and refunded" the style of the same name. "Unpaid", "Part paid" and "Paid" on the **PDF** are plain bold text with no colour. "Part paid" and "Paid" never appear on screen: AC-04.12's "Paid" is the word on the PDF (ARCHITECTURE 4.6).
- **Accounts:** Pending uses the under review style, Approved the confirmed style, Declined the needs attention style, Closed the awaiting payment style. An active admin uses the confirmed style, "Waiting for access" the under review style and a removed admin the awaiting payment style.
- **Emails in admin,** by job state (ARCHITECTURE 9):

| Job state | Words | Look |
|---|---|---|
| `pending`, up to 5 minutes | Waiting | under review style |
| `pending`, over 5 minutes | Waiting, with its age | needs attention style |
| `sending`, up to 10 minutes | Sending | under review style |
| `sending`, over 10 minutes | Sending, with its age | needs attention style |
| `sent` | Accepted by the email provider | awaiting payment style, because it does not mean delivered |
| `failed` | Failed | needs attention style |
| `unknown` | May have been sent | needs attention style |
| `skipped` | Skipped, with the reason | awaiting payment style |
| any, with `replaced_by` set | its own words as plain text, with a link to the new email | no badge and no age |

- **Reported figures** are what a distributor typed, so they are never green, red or ticked. "Reported amount matches invoice" and any other comparison of a reported amount, or a correction number, use the awaiting payment style in admin. On the pay page the hint beside the amount is `--text-body` with no tick. "Manually reconciled" and the labels saying who sees a text ("Customer-visible", "Admin only") use the awaiting payment style.
- **Other admin words:** an invoice PDF or bank account that is ready uses the confirmed style; an invoice PDF still being made the under review style; a bank account that is not ready the needs attention style; a replaced invoice version and a voided credit the awaiting payment style.

### Order timeline

Five steps: Order placed, Payment submitted, Payment confirmed, Delivery scheduled, Delivered. Every step has its name and, under it, its state in words: "Done", "Submitted", "In progress" (the current step), "Needs attention", "Cancelled" or "Upcoming". Before any payment, the current step is "Payment submitted" and reads "Not yet", not "In progress", so it never claims a payment was submitted (owner, 6 December 2026); it keeps the current step's dot and `aria-current`. The current step also has `aria-current="step"`; a cancelled or delivered order has none. Dot styles:

| Dot | Style |
|---|---|
| Done | `--success`, white tick |
| Submitted, not confirmed | `--charis-cream`, `--charis-brown` clock, 2px `--charis-gold` border |
| Current | `--charis-yellow`, `--text-strong` number, 2px `--charis-brown` ring |
| Problem | `--error`, white ! |
| Cancelled | `--error-tint`, `--error` ×, 2px `--error` border |
| Not reached | white, `--text-body` number, 2px `--text-body` border |

| Order | Placed | Submitted | Confirmed | Scheduled | Delivered |
|---|---|---|---|---|---|
| Awaiting payment | done | current | not reached | not reached | not reached |
| Payment under review | done | submitted, not confirmed | current | not reached | not reached |
| Payment needs attention | done | problem | not reached | not reached | not reached |
| Payment confirmed | done | done | done | current | not reached |
| Ready for delivery | done | done | done | done | current |
| Delivered / Done | done | done | done | done | done |

**A cancelled order** (either kind) shows only the steps that happened and still stand, then a "Cancelled" step with the cancelled dot. A submitted step that was never confirmed keeps the submitted style. No step is current, "Stopped" is not used, and later steps are left out. A voided confirmation does not count as a step that still stands; the event list below still shows all of it. A receipt sent after cancelling appears in the event list, not as a step.

### Panel for each payment message

One panel for each row of ARCHITECTURE 4.1, on every screen that shows it. Words and account details follow ARCHITECTURE; only the look is here. The first row that fits applies there, and so here.

| Row in ARCHITECTURE 4.1 | Panel (section 4) | Badge beside it |
|---|---|---|
| Closed as refunded | cancelled | Cancelled and refunded |
| Closed, no receipt since closing | cancelled | Cancelled |
| Closed, receipt received since | cancelled | Cancelled |
| Delivered | solid green | Delivered / Done |
| Ready, delivery date passed | waiting | Ready for delivery, and Overdue |
| Ready | solid brown | Ready for delivery |
| Confirmed | success | Payment confirmed |
| Under review | waiting | Payment under review |
| Needs attention, `wrong_receipt` | error | Payment needs attention |
| Needs attention, `other` | error | Payment needs attention |
| Payable, current PDF not ready | waiting | the order's own |
| Payable, account not allowed | waiting | the order's own |
| Needs attention, `short_payment` | waiting | Payment needs attention |
| Needs attention, `no_payment_found` | waiting | Payment needs attention |
| Awaiting payment | neutral | Awaiting payment |

The panel's colour says what the person should do, so it may differ from the badge: waiting is "read this before you pay or wait", error is "Charis needs something from you, and do not pay again". In the order list the message is plain text beside the badge.

## 3. Shape, spacing and shadow

| Token | Value | Used for |
|---|---|---|
| `--radius-pill` | `100px` | Hero CTA buttons, pill shapes |
| `--radius-xl` | `40px` | Product cards, the contact form panel, About CTA |
| `--radius-lg` | `20px` | Icon tiles |
| `--radius-md` | `15px` | Header CTA button, form fields, submit button |
| `--shadow-card` | `0 10px 30px 5px rgba(212, 212, 212, 0.69)` | Product cards |
| `--shadow-soft` | `2px 2px 20px 2px rgb(204, 204, 204)` | Distributor listing card |
| `--shadow-menu` | `0 0 2px 1px rgb(197, 197, 197)` | Mobile dropdown menu |

- **Page side padding (extension, except the 10%):** portal `10%`, admin `6%`, both `20px` at 649px and below.
- **Spacing scale (extension):** from the mockups. Of these, the website itself uses 10, 20, 40 and 80px: 4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 56, 80px. Usual gaps are 6px label to field, 12px in a group, 18-20px between fields or cards and 28px between page sections. Portal pages have 48px above and 120px below; admin pages 28px and 120px, so Ask Charis never covers the last control (§8.1 rule 9).
- **Portal page background:** `--charis-cream-soft` on sign-in, register, finish or complete profile, account messages and terms; `--surface` everywhere else.
- **Touch targets (extension):** at least 44px high for buttons, fields, menu items and icon links, the staff strip's Sign out included. A checkbox or radio counts with its label. Links inside text and the plain text links in the grey strip and footer are exempt.
- **Phones:** cards and panels go to `--radius-lg` with `22px 18px` padding, forms to one column, and pill buttons to full width.
- **Card hover:** border becomes `1px solid #DCDCDC`, the shadow is removed and the card scales to `1.02`. Transitions run 0.1–0.5s with ease.
- **Breakpoints:** write `max-width: 1024px` (tablet) and `max-width: 649px` (mobile) as plain numbers. CSS variables do not work in media queries. The portal must also pass at **375px** (PRD DES-06).

## 4. Components to recreate

### Header on the public website (reference)
- Left: `CharisLogo.svg`, 70px tall (50px at ≤1024px, 60px at ≤649px). Clicking it goes home.
- Right (owner, 6 December 2026: fewer items, with dropdowns, ready for the blog): **Home**, then three dropdowns **Products ▾** (Our Products, then each product page by name: Premium Date Fruit Syrup, Multi Grain Cereal, Multi Grain Whole Meal, Oats Cereal Mix, Dates Seed Tea, with the footer's names and links (owner, 7 December 2026), then Where To Buy), **Work with us ▾** (Distributors, Supermarkets) and **About ▾** (About Us, Blog), then the CTA **Get In Touch** with `#4D4637` background, white text, radius 15px and 10px padding. Home and the dropdown buttons are Nunito 600 16px, `#2D2D2D`, transparent background, each on one line, with a chevron (`react-icons` BiChevronDown, 18px) that turns over when open.
- **Dropdown:** opens on click or Enter and closes on Escape (focus back on its button), a click elsewhere, or choosing a link; one open at a time; `aria-expanded` on the button. White, radius 15px, `--shadow-menu`, 8px top and bottom padding, rows of at least 44px in Nunito 600 16px `#2D2D2D` with 18px side padding, `--charis-cream` on hover, the site's focus ring. The header sits on its own layer (`position: relative; z-index: 20`) so an open dropdown is above page pictures and cards. The header's scale (`--scale`) applies to the dropdown like the rest of the header.
- Padding: `20px 10% 10px`, laid out with flex and space-around.
- Below 1200px (`MENU_BREAKPOINT` in `apps/website/src/components/Header/menuBreakpoint.ts`; the seven items don't fit on one line from 1025px, so the breakpoint moved up as §F2.4 allows; only the menu rules moved, the logo rules stay at 649px) the links are hidden and a hamburger icon (`react-icons` BiMenu, 40px) opens a white menu with `--shadow-menu`, 200px wide: Home, then each group under its heading (Nunito 700 13px uppercase `--text-body`, 5.69:1 on white) with its links indented 12px, then Get in Touch. Every row is at least 44px tall.

### Home page sections on the public website (owner, 7 December 2026)
- Order (owner, 15 December 2026): hero pictures, Our Products, **Why people choose us** on a `--charis-cream` band with white cards, **Work with Charis**, **Where To Buy**, then the **Contact Us** block, then the footer, so the bands alternate cream, white, cream. The home page has no About Us section; About Us stays in the header's About menu and the footer, and the footer's last line says "Charis Foods is a registered trade mark of Pisonville Resources Ltd." (Nunito 13px, `--text-body`) under the copyright line.
- **Where To Buy** reuses the For supermarkets page's "Already sold near you" band (`forPage__band`, `--charis-cream`, `SoldNear.png`): label "Where To Buy", heading "Find Charis near you", the Where To Buy lead line and a **Find a shop** pill button to `/where`.
- **Work with Charis** reuses the For distributors page's two cards (`forPage__ways`, `forPage__wayCard`, yellow icon circle): For distributors (to `/distributors`) and For supermarkets (to `/supermarkets`), each with its title, one line and a pill button. The cards stack below 1025px.
- The Contact Us block moved out of Why people choose us to the end of the page; on phones it no longer pulls up under the section above.
- Animated: the picture, the icon circles and the buttons only, never the headings or text, and nothing with reduced motion.

### Portal header (ARCHITECTURE 4.1, `Header.dc.html`)
- **Grey strip** (`--surface-alt`, 14px, `--text-body`) with the public site's links, on the right (on the left at 649px and below, as in `Header.dc.html`), at every width. It has no "foodsfromcharis.com" label on the left, although `Header.dc.html` shows one (owner, 5 December 2026: "it does not need to be there"):

| Link | Address |
|---|---|
| Home | `https://foodsfromcharis.com/` |
| Our Products | `https://foodsfromcharis.com/#products` |
| About Us | `https://foodsfromcharis.com/about` |
| Where To Buy | `https://foodsfromcharis.com/where` |

- **White bar:** the logo (70px, 48px on phones) and a "Distributor portal" badge (14px, 700, `--charis-yellow-tint` with brown text), padding `20px 10% 14px`. "Get In Touch" is not here; Contact Us is in the footer.
- **Links:** Nunito 600 16px `--text-strong`. Hover: a 3px yellow underline. The current page: a 3px `--charis-brown` underline and `aria-current="page"`.

| Who | Links |
|---|---|
| Signed out | Sign in; **Become a distributor** (brown button) |
| Pending or approved | Dashboard, Products, Orders (approved only), Profile; **Cart** (brown button with a yellow count) |
| Declined, or profile not finished | Sign out only |
| Signed in through a password-reset link, account status still loading after 1 second, or failed to load | Sign out only |
| Account status loading for under 1 second | Nothing, so a press meant for Sign out cannot land on a link that replaces it |

- At 649px and below the links move into a menu opened by a 44px or larger button with a label and `aria-expanded`. The menu is white with `--shadow-menu`. The menu shows the cart as "Cart (n)". On phones, Cart also stays visible in the header outside the menu, with the number of lines when the cart is not empty, and after "Added to your cart." the Products page offers a **View cart** link (PR #78, 10 December 2026). Pending and approved distributors sign out with the button on Profile (`Profile.dc.html`), which shows even while Profile is loading or has failed to load, so there is always a way to sign out (AC-01.4).

### Footer
- Background `#F8F8F8`. Two short link lists, no product list (owner, 15 December 2026: each product is already in the header's Products menu, and "Become a distributor" repeated Distributors). On the website, four columns 40px apart with 6% side padding; three columns from 650 to 1000px; on phones the brand across the top, then Explore and Work with us side by side, then Social across the bottom:
  1. Logo (150px), "Charis Foods" (Nunito 700 32px), "Functional and wholesome foods." (400 16px)
  2. **Explore:** Our Products (`/#products`), Where To Buy, About Us, Blog, Contact Us
  3. **Work with us:** Distributors, Supermarkets, Distributor sign in (ARCHITECTURE §F2). The Distributors page carries the Apply button, so the footer has no "Become a distributor".
  5. **Social:** Instagram, Facebook, Twitter as 40px yellow circles (12px apart on phones)
- The portal footer has the same two lists (owner, 15 December 2026), with website addresses: **Explore** (Our Products, Where To Buy, About Us, Blog when its blog switch is on, Contact Us) and **Work with us** (Distributors, Supermarkets, Distributor sign in; before launch only Become a distributor), then Terms and privacy. Phase 6: Blog shows only when the blog switch is on (the website's is on since 7 December 2026, the portal's stays off until launch step 9), going to `/blog` on the website and to `https://foodsfromcharis.com/blog` after About Us on the portal (§B2.4). In the portal, each social circle sits inside a 44px link.
- Bottom line: copyright, Nunito 400 16px.
- **Footers on phones (≤649px; owner, 15 December 2026):** the brand block on top, then Explore and Work with us side by side, then Social (website). The site footer keeps 104px under its last line so the Ask Charis pill never covers it.
- The footer is content height on the site (owner, 6 December 2026: the full-screen footer and the "Designed by" credit were removed) and in the portal, because a full-screen footer gets in the way. Links, and nothing else (Distributors, Supermarkets and Distributor sign in switched on at launch step 9, ARCHITECTURE §F2; product links and Become a distributor removed, owner, 15 December 2026):

| Link | Address |
|---|---|
| Our Products | `https://foodsfromcharis.com/#products` |
| Where To Buy | `https://foodsfromcharis.com/where` |
| About Us | `https://foodsfromcharis.com/about` |
| Contact Us | `https://foodsfromcharis.com/contact` |
| Distributors | `https://foodsfromcharis.com/distributors` |
| Supermarkets | `https://foodsfromcharis.com/supermarkets` |
| Distributor sign in | `https://distributors.foodsfromcharis.com/sign-in` (portal: `/sign-in`) |
| Become a distributor (portal only, before launch) | `/register` |
| Blog (Phase 6, behind the blog switch: website on since 7 December 2026, portal off until launch step 9) | website: `/blog` (an in-app link); portal: `https://foodsfromcharis.com/blog`. The old `http://blog.charisfood.com` link is removed (owner, 6 December 2026, PRD Part B FR-63) |
| Instagram | `https://www.instagram.com/charisfoodng/` **Left out until confirmed** |
| Facebook | `https://www.facebook.com/charisfoodng/` **Left out until confirmed** |
| Twitter | `https://www.twitter.com/charisfoodng/` **Left out until confirmed** |
| Terms and privacy (portal only) | `/terms` |

- The social addresses are the ones the website uses. ARCHITECTURE 2 allows them but does not require them. The blog address is settled by Phase 6 (the website's own `/blog`, shown on both footers only when the blog switch is on). **The portal is built without the three social links.** Each is added only after Charis confirms it (section 9), so nothing unconfirmed can ship by being forgotten. With no social link confirmed, the Social heading is left out too.
- Bottom line: "© 2026 Charis Foods. All rights reserved." The website's "Designed by" credit is not copied.
- Social icons are `--text-strong` on yellow, each with a name for screen readers. A link that opens a new tab has `rel="noopener"`.
- The admin has no footer.

### Primary "pill" CTA (the site's signature button)
- `#4D4637` pill (radius 100px or 40px), 10px padding, containing a **60px yellow circle** (icon or arrow) and then white Nunito 700 16px text with 50px right spacing. Hover scales to 1.02.
- Use it for the big actions: **Place order**, **I have paid**, **Submit payment** and, in admin, **Record payment**. In admin, and on narrow forms, the circle is 48px and the padding `8px 36px 8px 8px`.

### Standard button
- `#4D4637` background, white Nunito 600 16px, radius 15px, padding 10px 16px. Use it for ordinary actions. Minimum height 44px.
- **Secondary:** white, brown text, 1px brown border. **Destructive:** white, `--error` text, 1px `--error` border.

### Cards
- White background, radius 40px, `--shadow-card`, 1px white border. Hover as described in section 3.
- Title Nunito 600 24px. Description 16px `#696666` (use this instead of the site's `#9A9A9A`, for contrast).
- Use them for product tiles and order summaries. For dense admin lists, use tables instead (PRD 14.2). No admin list is a stack of cards above 649px; see the layout rules (§8.1).

### Form fields (from the contact form)
- The fields sit on a yellow `#FFD336` panel with radius 40px.
- Each field has a `rgba(255,255,255,0.3)` background with `backdrop-filter: blur(24px)`, radius 15px, 20px padding and no border. Text is 500 18px.
- Submit button: `#C99F0A`, radius 15px, 20px padding, black text 500 18px.
- The bullets above describe the website. Weight 500 and Inter are not used in either app.
- **Portal changes (PRD 14.2 / DES-07 / DES-08):**
  - On **white** pages (most portal forms), use a white field with `1px solid #696666` (`--text-body`, 5.69:1), radius 15px, padding 12–16px, Nunito 16px, minimum height 48px (44px in admin).
  - Add a **visible label above every field**. The site only uses placeholders.
  - Fields are sized by what they hold (`--w-xs` 8rem to `--w-form` 40rem); forms are one column at most 40rem (§8.1 rules 1 and 2).
  - Focus follows section 8.
  - Show errors under the field in bold 14px `#C62828`, linked with `aria-describedby`; the field gets `aria-invalid` and a 2px `--error` border. Other entries stay.
  - **On a yellow panel** the field is white with a 1px `--charis-brown` border and 400 16px text, the error is a white chip (radius 15px, padding `4px 10px`), help text is `--text-strong`, and the submit button is `--charis-gold` with bold black 18px text.
  - Keep the yellow-panel style for one or two hero forms if you like, such as "Become a distributor".

### Icon chip
- A 30px circle with `--charis-yellow-tint` background. The site's icon is `#FFD336` (1.3:1); **in both apps the icon is `--charis-brown`**. It's a good fit for invoice and payment details (bank, account number, reference).

### Other components

| Component | Rule |
|---|---|
| Badge | Pill radius, 1px border, `4px 12px`, 700 13px, no wrapping; styles in section 2 |
| Copy button | White, 1px `--text-body` border, radius 15px, brown 600 text and icon, 44px high. Labelled with what it copies; says "Copied" in a polite live region. On the account number, the dealer reference, the invoice number and the amount to pay. **For a short payment the only amount with a copy button is the pending amount (₦Y);** the account number, dealer reference and invoice number keep theirs (ARCHITECTURE 4.1 and 4.6, AC-04.4) |
| Receipt picker | A real file input under a dashed `2px --text-body` box, `--charis-cream-soft`, radius 20px, "Choose files or take a photo". The box shows the focus ring with `:focus-within`. Each file is a row with name, size, a state in words (Waiting, "Uploading…", Uploaded, or the error) and Remove. There is no percentage: ARCHITECTURE does not ask for one |
| Neutral panel | `--surface-alt`, `--text-strong`, 1px `--text-muted` border, radius 15px, `role="status"` |
| Success panel | `--success-tint`, `--success` bold text, 1px `--success` border, radius 15px, `role="status"`. Longer text inside is `--text-strong` |
| Error panel | `--error-tint`, `--error` bold text, 1px `--error` border, radius 15px, `role="alert"`. Longer text inside is `--text-strong` |
| Cancelled panel | As the error panel, with the × icon and `role="status"` |
| Solid panels | Brown: `--charis-brown` with white text, for Ready. Green: `--success` with white text, for Delivered. Radius 40px, `role="status"`. No `--error` or `--text-strong` text inside |
| Waiting panel | `--charis-cream`, `--text-strong`, 1px `--charis-gold` border, radius 15px, `role="status"` |
| Large panels | The main message of an order, invoice or account screen uses its panel at radius 40px with a 2px border (20px radius on phones) |
| Acknowledgement | For a reference already used, or a similar credit (ARCHITECTURE 7.4): an error panel that names the other order, or the other credit when both are on this order, holding the tick, a labelled reason and nothing already ticked. Red and `role="alert"` are deliberate: ARCHITECTURE 7.4 refuses the call. The entries stay |
| Matching account | On an application whose phone, business name or address is on another account (ARCHITECTURE 4.2): an error panel with `role="status"` above the decision buttons, naming each account, what matches, and whether it is closed or declined |
| Saved attempt | For ARCHITECTURE 4.4: while asking, the loading state; if it did not succeed, a waiting panel above the form with the saved details and finished files, and the same button, which nothing presses by itself. If it succeeded, the normal result |
| Confirmation | Two steps, in place, not a dialog. Pressing the action (for example "Cancel order") checks the fields, then shows a `--charis-cream` panel, radius 15px, where the button was: the names, the figures and what the distributor will be emailed. It is used for the actions ARCHITECTURE 4.2 lists (Phase 3's actions added with the owner's approval of 5 December 2026; Phase 5's void an entry, void a loan, remove a receipt, lock a month (and Lock again), reopen a month, and record another salary for someone already paid, under the owner's build mandate of 6 December 2026, §R1), and no others; Phase 3 forms that collect several fields first (mark delivered, record payment, record return, record payout, change order) open as a panel on the page and their final button shows this confirmation; recording an exact payment is guarded by the empty fields and the bank tick instead. The entries above are locked meanwhile. It has two buttons: one that names the action ("Yes, cancel order"; destructive style if it is one) and "Go back". Focus moves to the panel, "Go back" or Escape returns it to the action, and nothing is sent before the second press. For Remove access the panel shows the person's name and email and holds the reason field, as ARCHITECTURE 5.4 says |
| Tabs and filters | 44px pills, 1px `--text-body` border; chosen: brown with white text and `aria-pressed` or `aria-selected` |
| Table | 15px cells, 13px 700 `--text-body` headings, `--border` under headings, `--border-soft` between rows, amounts right-aligned, `<caption>` and `<th scope>` |
| Checkbox and radio | Native, 20px, `accent-color: --charis-brown`, in a label at least 44px high that is the click target. Radios are in a `fieldset` with a `legend`. A tick that must be given starts empty |
| Select | Native, same box as a text field |
| Text area | Same box as a text field, resized vertically only |
| Date | Native date field, same box as a text field, with only these limits (Lagos dates). Delivery: from the later of the earliest date and today, no latest date. Actual delivery: from the day the order was placed to today. Bank credit and refund: up to today. Reported payment: from 90 days before the order to today. The delivery date also has the calendar in `AdminSchedule.dc.html`, as real buttons with full-date labels: 44px, chosen is brown with white text, unavailable uses the disabled style. The earliest date is also written beside it. The database refuses a wrong date either way |
| Money | Text field with `inputmode="decimal"`, "(₦)" in the label, right-aligned in tables only. Typed values follow ARCHITECTURE 6.1 and errors show beside the field |
| Quantity | Number field with `inputmode="numeric"`, and minus and plus buttons of 44px named for the product |
| One-time code | Text field with `inputmode="numeric"` and `autocomplete="one-time-code"` |
| Search and filters | Text and select fields with visible labels and a secondary Search button; chosen filters stay visible |
| Google button | White, `--text-strong` 700 text, 1px `--text-body` border, radius 15px, 56px high, Google's coloured logo unchanged, "Continue with Google" |

**Tables on phones.** Admin queues, the admin order search, payment review and the distributor's order list (PRD 14.1) become cards (radius 20px, 16px padding; the `22px 18px` in section 3 is for other cards and panels). In the order list each card shows the order and invoice number, date, total, badge, the message and any balance, and the open link. Any other wide table scrolls inside its own box, which can be reached by keyboard and has a name; the page itself never scrolls sideways. This replaces the general line in `mockups/README.md`. Checkout and receipt submission never need sideways scrolling.

### States (DES-07)

Words are those in ARCHITECTURE 4.2.

| State | Look |
|---|---|
| Loading | "Loading…" in `--text-body` with `role="status"`; a button in flight is disabled and keeps its label |
| Empty | "Nothing here yet." in `--text-body` in the same card or panel |
| Success | "Saved." in a success panel. A new order status is shown in that status's own look, never simply green: Awaiting payment neutral panel; Payment under review waiting panel; Payment needs attention the panel section 2 gives for its reason (`short_payment` and `no_payment_found` waiting, `wrong_receipt` and `other` error), with `role="status"`; Payment confirmed success panel; Ready for delivery solid brown; Delivered / Done solid green; Cancelled and Cancelled and refunded cancelled panel. A submitted receipt uses the waiting panel, or the cancelled panel if the order is cancelled |
| Error | Beside the field; a failed call uses an error panel and never shows success |
| Already done or out of date | Waiting panel with the current state ("Already confirmed by … at …"), not an error and not green |
| Disabled | `--surface-alt` background, `--text-body` text, `--border` border, no hover. What is missing is said beside it. Calendar dates that cannot be chosen use the same style, not strikethrough alone |
| Read-only field | `--surface-alt` background, `--text-strong` text |

## 5. Brand assets

| File (website `src/assets/`) | Use in the portal |
|---|---|
| `CharisLogo.svg` | Header and footer logo on screen. **Not the invoice PDF:** `pdf-lib` embeds only PNG and JPG |
| `CharisLogo.png` (to be added before the PDF sample, which ARCHITECTURE 4.6 requires before stage 3 is built) | Invoice PDF header. It is the 1317×597 transparent PNG already inside `CharisLogo.svg`, extracted unchanged. It sits beside the `invoice-pdf` function, in `supabase/functions/invoice-pdf/`, with the Nunito files the PDF embeds (regular and bold, ₦ included, and the licence), all checked in. The function never fetches a font or logo when it runs. The PDF sample (ARCHITECTURE 4.6) and the hosted proof (13) show that they are found |
| `public/favicon.ico`, `logo192.png`, `logo512.png` | Favicon and app icons |
| Product photos (`Oats1.png`, `Syrup1.png`, `MultiGrain1.png`, `WholeMeal1.png`, `DatesSeed.png`, ...) | Catalogue images until approved product photos are set in admin settings. Keep their proportions (`object-fit: contain`). |

Copies of the logo and icons are in `brand/` in this repo.

- Icons on the site come from **react-icons** (`bs`, `fi`, `bi`, `md`, `ti`, `ri` sets). Use react-icons in both apps for the same look.
- The site uses **react-router-dom v6**, which is fine to reuse.

## 5a. Emails (owner, 16 December 2026)

Every platform email and every Supabase Auth email uses one design, built in `supabase/functions/send-notifications/render.ts` and previewed in the "Charis emails: new look" page. Email apps ignore most CSS, so it is table layout with inline styles, 600px wide, Nunito with Segoe UI, Helvetica and Arial behind it.

- Page `#F8F8F8`; white card, radius 24px, 1px `#EFE9D8` border (no radius on phones).
- Header: `--charis-cream` band with the logo (`apps/website/public/email/charis-logo.png`, the wordmark from `CharisLogo.svg` on cream, shown at 140×63) and, on the right, "Distributor portal" or "Staff admin" (13px, 700, capitals, `--charis-brown`), then a 6px `--charis-yellow` line.
- The subject as the heading (27px, 800, `--text-strong`; 24px on phones); "Dear …," or "Hello," in 17px 700; paragraphs 16px, line height 1.6, `#4F4B45`.
- "From Charis: …" (a message staff typed): cream box with a 4px yellow left edge, radius 12px, the label "Message from Charis" (12px, 800, capitals).
- The link: the website's pill CTA (§4) in `--charis-brown` with a yellow circle and arrow, and words that say where it goes ("See your order", "Open My supermarkets", "Open the staff admin"); under it, in 13px, the address to copy.
- Sign-off "Thank you, / **The Charis team**"; footer in 13px muted text with why the person gets the email and foodsfromcharis.com; under the card, the trade mark line.
- A code (Auth reauthentication) sits in a cream box with a dashed yellow border, 32px 800, spaced letters.

## 6. Things on the website NOT to copy

- Clickable `<div>`s used as links and buttons. In the portal, use real `<a>` and `<button>` elements (keyboard access, PRD DES-08).
- `outline: none` on focused inputs. The portal needs visible focus.
- The global `--scale: 0.8` with `transform: scale()` on sections. It shrinks the layout and breaks hit areas and spacing. Use real sizes instead.
- Placeholder-only fields with no labels.
- A `100vh` footer.
- Unused font imports (Poppins, Quicksand), and Inter.
- `overflow-x: hidden` on `body`. It hides layout mistakes; fix the overflow.
- `target="blank"` without `rel`.
- White icons on yellow.
- `#D9D9D9` and `#CAC3AB`, each used once on the site. The apps do not use them.

## 7. CSS variables for both apps

```css
:root {
  --charis-yellow: #FFD336;
  --charis-yellow-tint: #FFD3362D;
  --charis-cream: #FFF6D6;
  --charis-cream-soft: rgba(255, 246, 214, 0.3);
  --charis-brown: #4D4637;
  --charis-gold: #C99F0A;
  --charis-gold-line: #C6A42E;

  --text-strong: #2D2D2D;
  --text-body: #696666;
  --text-muted: #9A9A9A;
  --text-navy: #091A24;

  --surface: #FFFFFF;
  --surface-alt: #F8F8F8;
  --border: #DCDCDC;

  --success: #2E7D32;
  --error: #C62828;
  --success-tint: #E9F4EA;
  --error-tint: #FDECEC;
  --border-soft: #F0F0F0;

  --font-main: "Nunito", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;

  --radius-pill: 100px;
  --radius-xl: 40px;
  --radius-lg: 20px;
  --radius-md: 15px;

  --shadow-card: 0 10px 30px 5px rgba(212, 212, 212, 0.69);
  --shadow-soft: 2px 2px 20px 2px rgb(204, 204, 204);
  --shadow-menu: 0 0 2px 1px rgb(197, 197, 197);

  --w-xs: 8rem;
  --w-s: 14rem;
  --w-m: 20rem;
  --w-l: 28rem;
  --w-form: 40rem;

  --page-padding-x: 10%;
  --page-bleed: 12.5%;
}

body {
  font-family: var(--font-main);
  color: var(--text-strong);
  background: var(--surface);
  -webkit-font-smoothing: antialiased;
}

button, input, select, textarea { font: inherit; }

@media (max-width: 649px) {
  :root { --page-padding-x: 20px; --page-bleed: 20px; }
}
```

The admin sets `--page-padding-x: 6%` and `--page-bleed: calc(6% / 0.88)` in its own stylesheet, inside `@media (min-width: 650px)`, so phones keep 20px. `--page-bleed` is the page padding measured against the page's own width, so a sticky footer bar (§8.1 rule 10) can reach both edges of the window.

## 8. Staff admin and focus

### Staff admin (DES-09, `docs/mockups/admin/`)
- **Yellow strip:** `--charis-yellow`, 14px 700 `--text-strong`, "CHARIS STAFF AREA: distributors can't see this", then who is signed in and Sign out. The menu also has Sign out on phones.
- **Brown bar:** `--charis-brown`, padding `14px 6%`, the logo (48px) on a white 15px tile, a yellow "Staff admin" badge, and white 600 links with a yellow underline: Queues, Orders, Applications, Distributors, then the later sections in the order §B3.1 lists, Notifications, Settings (Orders after Queues: owner, 10 December 2026). The Queues page is titled "Queues".
- **Page:** `--surface-alt`, with white panels: 1px `--border`, radius 20px (`--radius-lg`), 24px padding, no shadow.
- **Queue tiles:** white, radius 20px, label 14px 700, count 32px 900, age 13px 700. The chosen queue has a 2px brown border and cream background. Over 24 hours the age is `--error` and says "over 24 hours". Overdue counts from the delivery date. Upcoming and completed have no age, and neither has the supermarket "invoices needing a new version" tile, which shows its count and reason only (owner, 10 December 2026) (ARCHITECTURE 4.2).
- **Alerts** (unsent emails, bank account not ready) use the error panel with a button to the screen that fixes it.
- Internal and customer text are separate labelled fields, and the label says who sees it.
- At 649px and below the bar links move to a menu, as in the portal.
- **Navigation:** the main links are in the brown bar (ARCHITECTURE 4.2). The side nav in ARCHITECTURE 3 is the list of sections beside the Settings panels (`AdminSettings.dc.html`): 44px links, the chosen one cream with brown text; on phones it sits above the panel.

### 8.1 Layout rules for the admin and portal (owner approved the mockups, 13 December 2026)

These ten rules apply to every admin page and every portal form. They use only the §7 values plus the width tokens.

1. **A field is as wide as what it holds.** `--w-xs` 8rem (numbers: lead time, order, quantity), `--w-s` 14rem (phone, date, money, references, RC number, TIN), `--w-m` 20rem (selects, branch label, area), `--w-l` 28rem (names, email, website, search, title), `--w-form` 40rem (text areas, street address, notes, the form column). `.field` is at most `--w-l` unless given `.field-xs`, `.field-s`, `.field-m` or `.field-full`. Money and number fields are right aligned with tabular figures.
2. **Forms are one column, at most 40rem, left aligned.** Two or three short fields that belong together sit on one `.form-row`, aligned on the input line (subgrid over label, control, help, error). Labels in a row stay short; detail goes in help text. Sections of a long form are `h3` blocks in the same panel with a 1px `--border-soft` line, not a new card each.
3. **Labels and controls.** Label 14px 700 `--text-strong`, 6px above its control; help and errors 14px under it. Panel titles (`h2`) 20px 700. Admin controls 44px high, padding `0 14px`, text 16px, radius 15px; portal fields 48px. Ticks and radios: 20px box, 15px label, the whole line a 44px target, in rows or two columns when more than four.
4. **Filter bars are one wrapping row** (`.filters`): search `--w-l` (18rem when four or more filters share the row), selects 10rem to 13rem, dates 10rem, the Search button sized to its words at the end, Clear as a link button. Status filters that are really views are tabs above the row, with counts. On phones the filters go behind a **Filters** button (§W3.1), each control full width.
5. **Lists are dense tables** (`.table` in one white panel): headings 13px 700 `--text-body`, cells 15px with 12px padding, 1px `--border-soft` lines, hover `--charis-cream`. The first column is the record's name as a bold brown link with one 14px second line; statuses as §2 badges; money right aligned; dates as "13 Dec 2026". Row actions are link buttons in the last column, right aligned (destructive in `--error`), never a full button per row and never named after the row except through `aria-label`. Simple lists show text in each row; **Rename** turns only that row into a `--w-m` field with Save and Cancel. "Showing 20 of 48" and paging under the table. A table becomes compact cards (`.table-cards`) only at 649px and below, or, for a wide table (`.table-wide` inside a `.table-scope`), when the space it sits in is under 860px. A card has at most three short lines: the name line, one muted summary line of the other facts joined with " · ", then the status badge and the row actions.
6. **Buttons are ranked and sized to their words.** One primary (filled brown) per form at the bottom left; others secondary (white, brown border) or link buttons (no box, brown 15px 700 underlined, 44px target). Destructive actions are `--error` link buttons that open a confirm. No button is full width above 649px. A page's main action sits at the right of the title row. Choice tabs inside a panel are a compact segmented control (44px, 15px 600, the chosen one brown).
7. **Panels are as wide as what they hold.** Admin panels: white, 1px `--border`, 24px padding, no shadow, radius 20px. A form panel is about 44rem; a table panel is full width; a side preview or summary is 360px and sticky; two-panel pages use `minmax(0, 44rem) 360px` or two equal columns. Empty sections are one muted line in the panel they belong to.
8. **Facts, not sentences.** Read-only details use `.facts` (160px label column). Money breakdowns are table columns or a `.totals` row.
9. **Ask Charis never covers a control at rest.** The pill stays as §F3.1 and Part H. Admin and portal pages end with 120px bottom padding; every form's primary button, its "I have checked" tick and any sticky footer bar carry `data-bottom-cta`; sticky footer bars keep their buttons on the left and leave 220px clear on the right. Long table rows may pass under the pill while scrolling.
10. **Sticky footers stick to the window:** `position: sticky; bottom: 0` as the last child of the page, full width, white with a 1px `--border` top line, never between panels or over a field.

### Focus (both apps)
- Every control: `:focus-visible { outline: 2px solid var(--charis-brown); outline-offset: 3px; }`. Inside the brown bar, the solid brown panel and the solid green panel the outline is white.
- Never yellow on white (1.44:1). `Header.dc.html` draws that; do not copy it.
- A hidden input (file, checkbox) shows the ring on its visible area.

## 9. Approvals and open points

Everything below is an extension: the website does not have it. DES-03 needs each one approved. **The project owner approved rows 2 to 21 on 30 November 2026**, and later that day row 22 and these changes to approved rows: stuck emails (row 4), the brown ring on the timeline (row 5) and the brown underline on the current page (row 9). The owner also said yes to the fixes that put the mockup's state words on every timeline step and leave out unconfirmed links. Those two remove or name things and add no new style. The owner chose to record this here only. Row 1 was approved earlier. An extension added later is marked Pending until the owner approves it.

| # | Extension | Source | Status |
|---|---|---|---|
| 1 | `--error-tint` `#FDECEC`, and the idea of a success tint | mockups | Approved under the owner's delegation, 30 November 2026 (ARCHITECTURE 14) |
| 2 | `--success-tint` changed from `#E8F3E9` to `#E9F4EA` | contrast fix | Approved |
| 3 | `--border-soft` `#F0F0F0`: calendar, table-row and card lines | mockups | Approved |
| 4 | Badge styles, icons and the other account, email (stuck emails included) and admin words (section 2) | mockups; × icon and the replaced, voided and email-accepted styles are new | Approved |
| 5 | Order timeline: submitted and cancelled dots, the brown ring on the current step, and the cancelled order's steps | new | Approved |
| 6 | Panel for each payment message, and balances in their own panel | mockups; balance panel is new | Approved |
| 7 | App sizes: 900-weight page titles, 15px labels and table cells, 13px badges and table headings, 16px field text in admin | mockups; 16px in admin is new | Approved |
| 8 | Spacing scale, 6% and 20px page padding, phone card sizes, 44px touch targets | mockups; 44px throughout is new | Approved |
| 9 | Portal header: grey strip, "Distributor portal" badge, links, brown underline on the current page, and Cart | mockups (look set by ARCHITECTURE 4.1) | Approved |
| 10 | Footer at content height, `--text-strong` social icons in 44px links, Terms link, no designer credit | mockups; 44px links are new | Approved |
| 11 | Buttons: 48px pill circle, secondary, destructive, Google | mockups | Approved |
| 12 | White-page and yellow-panel fields with a 3:1 border, labels above, error text and white error chip | contrast fix | Approved |
| 13 | Brown chip icons | contrast fix | Approved |
| 14 | Copy button, receipt picker, tabs and filters, table, phone cards | mockups; darker borders are a contrast fix | Approved |
| 15 | Neutral, success, error, cancelled, waiting, large and solid panels | mockups | Approved |
| 16 | Acknowledgement and saved attempt | first from mockups, second new | Approved |
| 17 | Two-step confirmation with "Go back" | new | Approved |
| 18 | Checkbox, radio, select, text area, date and calendar, money, quantity, one-time code, search | mockups | Approved |
| 19 | Loading, empty, success, error, out of date, disabled and read-only looks | mockups; words set by ARCHITECTURE 4.2 | Approved |
| 20 | Staff admin: yellow strip, brown bar, grey page, white panels, queue tiles, alerts, settings side nav | mockups (look set by ARCHITECTURE 4.2) | Approved |
| 21 | Focus rings | contrast fix | Approved |
| 22 | Neutral style for reported figures, "Manually reconciled" and who-sees-it labels (section 2), where the mockups draw green, red and amber | new | Approved |
| 23 | Phase 3: the two-step confirmation extended to the supermarket and payout money actions (§S1) | new | Approved by the owner, 5 December 2026 |
| 24 | Phase 5 Business records: the two-step confirmation for void an entry or loan, remove a receipt, lock (and Lock again) and reopen a month, and "Yes, record another" / "No, untick" for a second salary; the row highlight in `--charis-cream`; the "Always on" label on system categories; the Counted column on lists opened from a report figure; profit and loss shown as words with `--success` and `--error` text | §R1 | Approved under the owner's build mandate, 6 December 2026 |
| 25 | Phase 6 Blog: topic buttons and tag pills, the reading column and the quote's yellow bar, share links with yellow icon circles, the author box, grey loading shapes, the admin Live, Draft and Taken down badges, the History Before and After boxes, the Distributors and supermarkets reminder panel | §B5 | Pending |
| 26 | Phase 7 Help: the Ask Charis box and button in the admin and portal, the Ask and Your questions tabs, the new-reply dot, the unseen reply bar, the Your questions cards and the Questions for the team cards (§H1 to §H5) | new | Pending the owner's approval with PR #82 |

### Before launch, as part of the Design gate (ARCHITECTURE 11.1)

Charis's review of the screens (DES-10) is not finished until these are recorded, by a named person:

- **Links:** Charis confirms the three social addresses, one by one. Only a confirmed address is added. (The blog address is settled by Phase 6: `/blog`, behind its switch.)
- **Copyright:** Charis confirms "© 2026 Charis Foods. All rights reserved."
- **Section 9:** no row is Pending.
- **Comparison with the website (DES-05):** registration, catalogue, checkout, payment instructions, order history and admin payment review, running locally with test data, are compared with the live website at the same desktop and 375px sizes.
- **Contrast and look (DES-07, DES-08):** the pairs in section 2, every badge, panel and timeline row, and that nothing about an unconfirmed receipt is green, are checked on the built screens against this file. Where a mockup differs on colour, size or state, this file is right.

This list adds to the architecture's checks and replaces none. These are still needed and are recorded where ARCHITECTURE says: every gate in 11.1, with the wording gate; its step 9 for the public website's links; the real iPhone upload (4.5); the PDF sample (4.6); and the 375px, keyboard and focus checks (12).

---

## Part W: Where To Buy

Covers the website's Where To Buy page (`/where`) and the staff admin's Outlets section. Built as Phase 2. Its sections are numbered §W1, §W2 and so on; a § number with no letter is a core section of this document.

**Draft v8** | 6 December 2026 (v8: result cards start at the left, owner, 6 December 2026: "this should not be in the middle if it has just one supermarket"; v7: the page top in the About Us style with the ringed LadyWithABaby photo, shop cards in the site's Card and WhyCard look, more space, and only the photo and the cards' pin circles moving, owner, 6 December 2026; v6: a place with no shops reads "We don't have shops in Kano State yet.", owner, 6 December 2026; v5: the outlet card shows no phone, WhatsApp, email or website, and the admin's Contact section says it is for staff only, owner, 6 December 2026; v2: product filter in, no listing permission needed, every admin manages outlets; v3: no map positions; v4: the five-reviewer review of PR #21 and the owner's decisions of 4 December 2026: chips wrap on phones, no copying from distributor profiles, one not-found wording, phone rules for every screen, new styles listed for approval in §W6)

This describes each screen for Phase 2: the public Where To Buy page on `foodsfromcharis.com`, and the new Outlets section in the staff admin. Clickable mockups: https://claude.ai/artifact/5pELrfVUwzjDgxJoGQzDHd (two pages: Website and Staff admin). A snapshot is saved in `docs/mockups/where-to-buy/`.

---

### W1. What to keep from the current page

The current `/where` page (`WhereTo.jsx`, `Distributor.jsx`) sets the look. Keep:

- The About Us style page top (owner, 6 December 2026: "i dont like this headers with the images on where to buy and distributor etc.. it should look like about us.. with the scrolling effects and all.."; approved mockup https://claude.ai/artifact/5pELrfVUwzjDgxJoGQzDHd): the title, the lead line and the search card on the left, and the `LadyWithABaby.jpg` (a smaller copy of the site's `LadyWithABaby.png`) photo in the yellow-ringed circle on the right. No cream band and no corner product pictures.
- The shop card in the site's own Card and WhyCard look (§W2.5; owner, 6 December 2026: "use the font and style on home, about us, products and not just make up our own").
- The site header and footer unchanged.

Change:

| Today | Phase 2 |
|---|---|
| Hero is `100vh` tall, so the list is below the fold | The About Us style top (§W2.1): title, lead line and the **search card** on the left, the ringed photo on the right, so search is the first thing seen (owner, 6 December 2026) |
| Cards are full-width with 70px padding, one per row | Cards 360px wide in the site's Card and WhyCard look, wrapping (three per row at 1440px, one on phones), `--radius-xl` corners, `--shadow-card` (§W2.5; owner, 6 December 2026) |
| Card name 30px | 24px (h3), so long names and branch labels fit |
| Phone and address are plain text | No phone or other contact details on the card (owner, 6 December 2026); Get directions is a button |
| "-" for missing phone | Row left out |
| Clickable `div`s, no focus | Real links and buttons, visible focus (§6) |

---

### W2. Public page: `foodsfromcharis.com/where`

#### W2.1 Layout (desktop, ≥1025px)

```
┌──────────────────────────── site header ─────────────────────────────┐
│                                                                       │
│  Where To Buy             (title, lead and search on the left;        │
│  Find a supermarket, store…  ringed photo on the right)   ( photo )   │
│                                                                       │
│   ┌─────────────────────── search card (white) ───────────────────┐   │
│   │ Town, city or state          or choose a town                 │   │
│   │ ┌──────────────────────────┐ ┌───────────────┐ ┌──────────┐   │   │
│   │ │ 📍 e.g. Port Harcourt or…  │ │ All towns   ▾ │ │ Search ● │   │   │
│   │ └──────────────────────────┘ └───────────────┘ └──────────┘   │   │
│   └───────────────────────────────────────────────────────────────┘   │
│   (title, lead and search on the left; ringed photo on the right)     │
├───────────────────────────────────────────────────────────────────────┤
│  9 shops that sell Charis Foods (or: 9 shops in Port Harcourt, Rivers │
│                              with "Show all shops")                   │
│  [All 9] [Supermarket 6] [Grocery store 2] [Other 1]                   │
│                                                                       │
│  ┌──────────── card ───────────┐   ┌──────────── card ───────────┐    │
│  └─────────────────────────────┘   └─────────────────────────────┘    │
│  ...                                                                  │
│                                                                       │
│  Can't find a shop near you?  Contact us · Become a distributor       │
├──────────────────────────── site footer ─────────────────────────────┤
```

- Content width: max 1208px with 24px side padding, so three 360px cards and their 40px gaps share a row on desktop (owner, 6 December 2026: "Three per row"); 16px side padding on phones.
- The search field takes at most 60 characters. Pressing Search with it empty keeps the shopper there and says under the field "Type a town, state or shop name."; with one letter it says "Type at least 2 letters." A refused search (`invalid_fields` on `q`) shows that field message, never the can't-load panel.
- Page top (owner, 6 December 2026: "it should look like about us" and "we should have an image like the others in phase 4"): no cream band and no product pictures. Title "Where To Buy" in Nunito 900 64px and the 18px `--text-body` lead line "Find a supermarket, store or distributor near you that sells Charis Foods.", with the search card under them. On the right, `LadyWithABaby.jpg` (a smaller copy of the site's `LadyWithABaby.png`) in a 420px circle with a 22px `--charis-yellow` ring, 56px from the text. The photo fades in from the right; the title, lead line, search card and filter buttons never move (owner, 6 December 2026: "do not scroll where to buy its a lot", "dont scroll this"). Reduced motion turns all movement off.
- Search card: white, 28px radius, `--shadow-card`, 24px padding, max width 820px, left-aligned under the lead line, with 200px below it before the results (owner, 6 December 2026). The search field takes a row of its own, with the town list and Search under it; on phones they stack.
- Tablet (650px to 1024px): the page top stacks, with the photo first, centred, in a 340px ring, then the title, the lead line and the search card. Cards wrap to what fits (chosen in the build, PR #49, 6 December 2026), starting at the left (owner, 6 December 2026: "this should not be in the middle if it has just one supermarket").
- Field: label above ("Town, city or state", Nunito 600 16px); input with `1px solid --charis-gold-line` (the site's outlined search style), `--radius-md`, 16px padding, location icon on the left, 18px text.
- Search button: the site's **pill CTA** (brown pill, 48px yellow circle with a search icon, white Nunito 700 text). On mobile, it drops below the field at full width.
- "or choose a town" (Decision, owner, 5 December 2026: "why not a dropdown of towns"): a native `<select>` styled as a field. First "All towns", then one group per state with outlets ("Rivers State"), holding "All of Rivers (9)" and each town with outlets and its count ("Port Harcourt (9)"). It shows the place being viewed; for a neighbourhood, a shop name or a place not in the list it shows that search as a greyed first entry ("Trans Amadi", "Shops named 'Kitchen World'"). Choosing "All towns" always shows every shop again.
- Choosing a suggestion puts its name in the field ("Port Harcourt"), so the field never keeps half-typed letters. Choosing from the town list, opening a shared address, or going Back or Forward puts that place in the field; "All towns" and "Show all shops" clear it. While the shopper is typing, a search reply (first load, a filter, Try again) never changes the field.

#### W2.2 Type-ahead suggestions

- Opens under the field after 2 characters, filled from `outlet_places(q)`. Suggestions match the start of a town, other name or state, and Search falls back to the same rule, so whatever is suggested is also found by pressing Search. A reply for older text is ignored, so fast typing or Back never shows stale suggestions or results. White panel, `--radius-md`, `--shadow-menu`, max 6 rows.
- Combobox pattern: the field has `role="combobox"`, `aria-expanded` and `aria-activedescendant`; each row is a `role="option"` with no button inside it.
- Each row: place name in Nunito 600, state in `--text-body`, outlet count right-aligned ("Port Harcourt · Rivers · 9 shops"). States show as "Rivers State · 9 shops". Up to 3 matching shops follow the places, as "Kitchen World · Abuloma, Port Harcourt"; choosing one opens the name search. When more than 6 rows match, the rows are shared out in turn between towns, states, neighbourhoods (up to 3) and shops (up to 3), so each kind that matches keeps at least one row; they still show in that order.
- Matched letters in bold. Arrow keys move, Enter chooses, Escape closes. The highlighted row has a `--charis-cream` background.
- If nothing matches: one row "No suggestions for 'Xyzville'. Press Search to see where Charis is sold." It is true for an unknown place and for a real town with no shops yet. The page never tells a shopper they misspelled a place. Pressing Search then shows the right state from §W2.6.

#### W2.3 Before searching (all shops)

(Decision, owner, 5 December 2026, replacing the browse chips.) The page opens with every published shop, headed "9 shops that sell Charis Foods" (wording "Charis Foods": owner, 5 December 2026), grouped under town sub-headings, with the type and product filters. The search field and the town list narrow it down, so nobody lands on an empty page. If no shop is published at all, it says "Shops appear here as Charis adds them." If the town list cannot load, a line under the search card says "We couldn't load the towns right now." with Try again and Contact us; the shops still show.

Chip style (for the type and product filters, and the town chips in the not-found and "Did you mean" states): white, `1px solid --border`, `--radius-pill`, 10px 18px padding, Nunito 600 16px; hover and focus border `--charis-brown`.

#### W2.4 Results header and filters

- Heading (h2, Nunito 700 40px; 30px on mobile; owner, 6 December 2026): "9 shops in Port Harcourt, Rivers". Cards are ordered by area, then name. For a state: "9 shops in Rivers State", then results grouped under town sub-headings (h3) in alphabetical order.
- Neighbourhood search: "3 shops in Trans Amadi", grouped under town sub-headings when the area is in more than one town. Suggestions list matching areas as "Trans Amadi · 3 shops".
- Shop-name search: "1 shop named 'Kitchen World'" (or "3 shops named 'Wide Choice'"), grouped under town sub-headings when they are in more than one town.
- "Show all shops" (beside any place heading) goes back to every shop and clears the field.
- **Type chips:** same chip style; the selected chip is brown with white text and a tick icon (so selection isn't shown by colour alone). Counts in each chip. "All" first.
- **Product filter (FR-23):** a second row labelled "Stocks", one chip per product that is switched on and usually stocked by at least one shop in the results. Switched-off products never get a chip or a count.
- Filter changes update the list in place and the count in the heading, and are announced to screen readers ("Showing 8 supermarkets").

#### W2.5 Outlet card

Shop cards use the site's Card and WhyCard look (owner, 6 December 2026: "use the font and style on home, about us, products and not just make up our own"). On desktop and tablet the cards start at the left edge of the results, under the heading, and wrap from there, so a single card, or a last row of one or two, sits at the left (owner, 6 December 2026: "this should not be in the middle if it has just one supermarket"); the loading placeholders do the same. Rows are 200px apart (140px on phones) and columns 40px apart (owner, 6 December 2026: "more space after each card row", "little more space"). Cards stay still; each card's yellow pin circle zooms in (grows from 60% and fades in), like the numbered step circles on the new distributor pages (owner, 6 December 2026: "the cards should not scroll they should just do the same effect done in phase 4").

```
┌──────────────────────────────┐
│             (📍)             │
│   Wide Choice Supermarket    │
│        [Supermarket]         │
│       Ada-George Road        │
│        General store         │
│  Plot 170, Ada-George Road,  │
│ Rumuochita, Port Harcourt,   │
│           Rivers             │
│ Usually stocks: Oats Cereal  │
│   Mix · Date Fruit Syrup     │
│                              │
│    [(➤) Get directions ]     │
└──────────────────────────────┘
```

| Part | Style |
|---|---|
| Card | White, 360px wide (330px on phones), at least 440px tall on desktop, `--radius-xl`, 1px white border, `--shadow-card`, 40px 28px 32px padding, everything centred |
| Pin circle | 80px `--charis-yellow` circle with the `TiLocation` pin in `--text-strong`; the only part of the card that moves (`zoom-in`) |
| Name | Nunito 600 24px, `--text-strong` |
| Branch label | Nunito 600 16px, `--text-strong` |
| Type badge | Under the name: `--charis-cream` background, `--charis-brown` text, Nunito 600 14px, `--radius-md`. "Charis distributor" uses `--charis-yellow` background with `--text-strong` text |
| Description and address | 16px `--text-body` (not the site's `#9A9A9A`, for contrast). Address, area, town and state in one line that wraps |
| Contact details | None. The card never shows a phone, WhatsApp, email or website, even when staff have saved them (**Decision**, owner, 6 December 2026: "in Where To Buy page we should not put the phone numbers of the supermarkets.. I don't think they would want there numbers out", then "All contact details") |
| Usually stocks | 14px `--text-body`, product names separated by " · ", only products currently switched on. Left out entirely when none are ticked or all ticked ones are off |
| Get directions | The site's `about__button` pill: `--charis-brown`, 40px radius, a `--charis-yellow` circle with a navigation icon, white Nunito 600 16px text. Opens maps in a new tab, searched by the shop's name and address joined and encoded with `encodeURIComponent` (names contain "&"), accessible name "Get directions to Wide Choice Supermarket, Ada-George Road (opens in new tab)" |

The button is at least 44px high.

#### W2.6 States

| State | What shows |
|---|---|
| Loading | Heading placeholder + 4 grey placeholder cards (`--surface-alt`, gentle pulse; no pulse if the visitor prefers reduced motion) |
| Town empty, state has outlets | Cream notice panel (`--charis-cream`, `--radius-lg`): "No shops in **Ikeja** yet. Here are 4 in Lagos State." then the state's results |
| Nothing in town or state | Cream panel with location icon: "We don't have shops in **Kano State** yet." (a town or neighbourhood is named the same way; owner, 6 December 2026) + pill CTA **Contact us** + outlined **Become a distributor** (Phase 4 FR-42 sends it, and the footer note's, to the website's `/distributors`) |
| Place not recognised (no town, state or shop name matches after pressing Search) | Cream panel: "We don't have shops for '**Xyzville**' yet." and "Choose a town below, or contact us." + chips for the towns that have shops + **Contact us** + **Become a distributor**. Never "check the spelling" |
| The start of what was typed matches several places with shops ("Ka": Kano, Kaduna), or a place and a published shop name | Heading "Did you mean…?" and one chip per place with its count (towns, then states, then neighbourhoods), each opening that result. Published shops whose name contains the typed text follow the places, up to 3, each opening that shop's name search (Decision, 5 December 2026), so part of a shop name is found by Search as it is by the suggestions. Never "We don't have shops" while there are choices |
| Same town name in more than one state ("Surulere") | Heading "Which Surulere?" and one chip per state with its count, e.g. `Surulere, Lagos (3)`, each opening `?state=…&town=…`. A town with no shops yet shows `(0)` and opens the fallback or empty state. The towns only: an exact place name is never mixed with shops (the lead's choice, as built; not yet confirmed by the owner). |
| Filters match nothing | "No shops match these filters." + **Clear filters** button (outlined) that clears both chip rows |
| Can't load | "We couldn't load shops right now." + **Try again** button + Contact link. Rest of the page still works |

#### W2.7 Mobile (≤649px, must pass at 375px)

- Page top (owner, 6 December 2026): the photo first, centred, 260px with a 16px ring, then the title at 40px, the 18px lead line and the search card. 140px between the search card and the results, and between card rows.
- Search card: full width minus 16px each side, 20px padding, Search button full width below the field.
- After a search, the page scrolls to the results heading.
- Filter chips (type and product) **wrap onto more lines**; nothing scrolls sideways, not even inside a strip (AC-21.8). Every product chip is visible.
- "Show all shops" and every chip are at least 44px tall.
- Cards one per row, 330px wide, centred (owner, 6 December 2026).
- Suggestions: the panel spans the search card's width; rows are at least 44px tall.
- Empty, not found, loading and can't-load states: the same panels as desktop at full width, with their buttons full width and stacked.

#### W2.8 Address and page title

- `/where` → all shops. `/where?state=rivers&town=port-harcourt` → town results. `/where?state=rivers` → state results. `/where?name=kitchen+world` → shop-name search. `/where?area=trans-amadi` → neighbourhood results. Filters add `&type=supermarket` and `&product=<product id>`. State and type slugs never change. A town's slug is fixed once a shop there has been on the website, so shared links keep working after a rename; before that, correcting a mistaken town also corrects its slug (PRD AC-28.1).
- Page title updates: "Where to buy Charis in Port Harcourt | Charis Foods".

---

### W3. Staff admin: Outlets section

Uses the admin look from the Phase 1 mockups: yellow "CHARIS STAFF AREA" strip, brown bar, grey work surface with white panels, dense tables, Nunito throughout. Add **Outlets** to the side nav (after Distributors), with sub-items **All outlets**, **Towns** and **Outlet types**. Every admin account sees the whole section.

#### W3.1 Outlet list (`/outlets`)

```
Outlets                                                [ + Add outlet ]
Published 9 · Draft 2 · Hidden 0

[Search name, phone, address…]  [Status ▾] [State ▾] [Town ▾] [Type ▾]

┌──────────────────────────┬──────────────┬───────────────┬───────────┬──────────────────┐
│ Name / branch            │ Type         │ Town, state   │ Status    │ Last change      │
├──────────────────────────┼──────────────┼───────────────┼───────────┼──────────────────┤
│ Wide Choice Supermarket  │ Supermarket  │ Port Harcourt │ ● Published│ 2 Dec · Ada O.  │
│ Ada-George Road          │              │ Rivers        │  View ↗   │                  │
│ Maryland Supermarket     │ Grocery store│ Port Harcourt │ ○ Draft    │ 3 Dec · system  │
│  V2R6+2PJ, Eneka Link Rd │              │ Rivers        │           │                  │
│  ⚠ Address has map code  │              │               │           │                  │
└──────────────────────────┴──────────────┴───────────────┴───────────┴──────────────────┘
```

- Status badges, text plus colour: **Published** (green `--success` text on pale green), **Draft** (`--text-body` on `--surface-alt`), **Hidden** (`--charis-brown` on `--charis-cream`, eye-off icon).
- Under the name: the branch label, or the street address when there is none, so two same-named shops can be told apart.
- A draft that can't be published yet shows "⚠" and a short form of what stops publishing (architecture §W4.1): "Missing: address", "Address has map code", "Town inactive", "Type retired". Optional fields such as phone are never listed.
- A hidden outlet shows its hide reason under the name ("Hidden: Distributor account closed").
- An outlet whose linked distributor account has been closed shows "Linked account closed" under the name, whatever its status. Staff may still publish it (a decision of 4 Dec 2026).
- "Last change" shows the date and the person.
- Whole row opens the outlet; "View ↗" opens the public result for that town.
- Phone (≤649px): rows become stacked cards with the same fields; filters collapse behind a **Filters** button.

#### W3.2 Add / edit outlet (`/outlets/new`, `/outlets/:id`)

Two columns on desktop: **form** (left, about 60%) and **live preview** of the public card (right, sticky). On phone (≤649px): one column, sections stacked in the same order, the preview behind a "Preview" button that opens it full screen with a Close button, the publish-blocked list at the top, and the footer bar's buttons full width and stacked (Save and publish first).

On every existing outlet, of any type, a **Buys from Charis** panel sits at the top of the page, above the shop details (owner, 12 December 2026). Not yet buying: the line "Tick this only for a shop that orders from Charis and gets Charis invoices. Shops supplied only by distributors stay unticked." and the tick **This shop buys from Charis**. Ticked, it shows "How it is billed" with two choices: **Add it as a branch of a supermarket that already buys from Charis (that supermarket pays)**, chosen first, with the select **Supermarket it belongs to** (every open supermarket, including one whose shops have all stopped, shown as "{name} · {n} shops · {reference}", "Loading…" until the list arrives); or **It is a new supermarket and pays its own invoices**, with Name on invoices, Billing contact (optional), Billing phone (optional), Billing email (optional), Billing address, Billing state and Billing note (staff only), filled in from the shop. Save; a matching name or phone shows the duplicate warning and "It is a different business: save". Buying: a neutral line "This shop buys from Charis and pays its own invoices." or "Billed to the head office {name}, with {n} shops.", the reference and **Open its orders and statement**; the muted line "Who earns on this shop's orders is set on its supermarket page. To add another shop to this supermarket, open that shop in Outlets, tick Buys from Charis and choose {name}."; the same billing fields filled from the account (with "These billing details are shared by all {n} shops billed to this head office." when shared) (saved with the page's Save button, below); and **Stop buying from Charis** (reason, in-place confirmation: "New orders can no longer be made for this shop. Its past orders and invoices stay, it stays in Outlets and on Where To Buy, and its supermarket stays open, so the shop can rejoin it later."). `/outlets/new?type=supermarket` opens a new outlet with the Supermarket type chosen.

**One Save per page** (owner, 31 December 2026): the Buys from Charis panel has no Save of its own. The page's Save button at the bottom (Save changes, Save draft, Save and publish or Publish on website) saves the shop details first and then the billing, if it was changed, so there is never a second button to find. If the billing is refused, its message shows in the panel and the bar says "The shop details are saved, but Buys from Charis is not yet. Check it above, then save again." Only "It is a different business: save" stays in the panel, as the answer to the duplicate warning. The same holds for a product in Settings: its sizes have no Save of their own, and **Save product**, at the bottom of the product, saves every changed size first, then the product. Every Save button in the admin is the dark main button. A green success message ("Saved." and the like) goes away by itself after 8 seconds, so the message after the next save is clearly new; error and warning messages stay until the next action.

Form sections, each a white panel with an h3:

1. **Business** — Business name, Branch label, Outlet type, Short description (character counter, 120 max).
2. **Location** — State (select), Town (searchable select of that state's towns, with "+ Add new town" opening a small inline form), Area / neighbourhood, Street address (help text: "Full address as you'd give it to a driver. Directions use this, so it can't contain a map code like RXF5+FVR.").
3. **Contact (all optional, staff only)** — a note "For Charis staff only. The website never shows a shop's phone, WhatsApp, email or website.", then Phone, WhatsApp ("Same as phone" checkbox), Email, Website or social link. Phone help text: "The shop's business number, e.g. 0806 917 5834. Never a person's private number." Website help text: "Starts with https://".
4. **Products this shop usually sells** (FR-23) — checkboxes of every Charis product on the product list, with product photo thumbnails. Staff tick what the shop sells. A product switched off in the catalogue shows "Switched off: not shown on the website" beside its box.
5. **Charis distributor link** — "Linked distributor account (optional)": search by name or dealer reference among **approved** accounts only. Choosing one fills in the business name only if it is empty, and shows "Nothing else is copied from their account. Type the shop's contact details yourself." There is no copy button. A linked account has **Remove link**, available at any time.
6. **Notes** — Internal note field, labelled **"Internal note (staff only, never shown on the website)"** with a lock icon.

Footer bar (sticky at the bottom of the window, last on the page, buttons on the left): **Save draft** (outlined), **Save and publish** (pill CTA), and, for a draft that was never published, **Delete draft** (text button, `--error` text) opening a dialog "Delete this draft? It is removed from the list and cannot be restored here. Its history is kept in Charis's records." with **Cancel** and **Delete draft**. For a hidden outlet: **Save changes** (outlined) and **Publish on website** (pill CTA), with the same publish checks. For a published outlet: **Save changes** (pill) and **Hide from website** (text button, opens a dialog asking for a reason: "No longer stocks Charis", "Shop has closed", "Details being checked", or "Other", which shows a required text field; **Hide outlet** stays disabled until a reason is chosen and, for Other, typed). Buttons are disabled while a save is in flight.

- Duplicate (AC-25.3): when the save is refused because another outlet in the same town has the same name and neither has a branch label, a yellow-tint panel above the footer says "There's already a 'Wide Choice Supermarket' in Port Harcourt. Add a branch label, or confirm this is a different business." with a link to the other outlet and a checkbox "This is a different business". Saving again with it ticked records the confirmation.
- Publish blocked: list every problem the server returns at the top of the form, in the words in architecture §W4.1, each linking to its field. The same list appears when **Save changes** on a published outlet is refused.
- Save and publish is two steps: the details are saved first. If publishing is then refused, the form says "Saved as a draft. It can't go on the website yet:" above the list of problems.
- A town's state can be corrected until a shop in the town has been on the website; after that the State field is shown read-only when editing a town (PRD AC-28.1).
- Words for other answers: duplicate (the panel above); publish refused (ARCHITECTURE §W4.1 words); a town or type in use (§W3.4, §W3.5); `not_found` "This outlet was deleted by someone else." with a link back to the list; `wrong_status` "This outlet has changed. Reload to see it."; a field code `taken` "That name, or the web address of a town once called that, is already used in this state."; `invalid` the field's help text in `--error`.
- An exact repeat of your own save shows "Saved". An out-of-date save with different details shows the stale dialog below, even when the last change was yours.
- Stale edit (AC-25.6): dialog "Ada O. changed this outlet at 14:02. Reload to see their changes." with **Reload** (your typed changes are listed so they aren't lost silently).
- Errors under each field in `--error`, labels above every field, visible focus (§4 Form fields).

#### W3.3 History (on `/outlets/:id`)

A **History** tab beside **Details**, using the shared `Timeline` component from Phase 1: each entry shows what happened, field changes as "Phone: 0806 917 5834 → 0803 …", reason for hiding, linking or unlinking a distributor (naming the account), staff name and time (Lagos time). On phone it is a single column. History has no edit or delete controls.

#### W3.4 Towns (`/outlets/towns`)

- Table grouped by state: Town, Other names (as small chips), Published outlets count, Active.
- **Add town** opens a side panel: State, Town name, Other names (type and press Enter to add each), Active.
- Making a town inactive while it has published outlets shows: "Port Harcourt has 9 published outlets. Move or hide them first." with a link to that filtered list.
- Phone: the table becomes stacked cards (town, other names, count, active); the side panel opens full screen.

#### W3.4a Closing a distributor (Phase 1 screen, `/distributors/:id`)

When the account has published shops linked to it, the existing Close dialog adds a section: "Shops on Where To Buy linked to this account: Kitchen World (Abuloma), …" and two radio choices, **Hide these shops from the website** and **Leave them on the website**. Neither is chosen at first, and **Close account** stays disabled until one is. If the linked shops change while the dialog is open, closing is refused and the dialog shows the new list to choose again. Accounts with no linked published shops see the dialog as today.

When staff **reopen** an account, the Reopen dialog lists the shops that were hidden when it closed ("Shops hidden when this account closed: …"), each with a **Publish on website** button that runs the usual publish checks. If none were hidden, the dialog is as today.

#### W3.5 Outlet types (`/outlets/types`, any admin)

Simple list with **Move up** / **Move down** buttons, Rename, and Retire (no drag, so it works the same with a keyboard and on a phone). Retired types show greyed with "Retired" text. Retiring a type that published outlets use is refused with: "8 published outlets use Supermarket. Change their type or hide them first." and a link to that filtered list.

---

### W4. Accessibility checklist for this phase

- Search field has a visible label, and suggestions follow the combobox pattern (`role="combobox"`, `aria-expanded`, `aria-activedescendant`).
- Result count changes are announced (`aria-live="polite"`).
- Every card's links say which shop they are for.
- Chips are buttons with `aria-pressed`.
- Contrast: no white text on yellow; body text at least `--text-body`.
- Reduced motion respected for placeholders and card hover.

### W5. Mockups

The snapshot in `docs/mockups/where-to-buy/` has desktop versions of all nine screens below and phone versions of two (website town results, admin outlet list). The other phone layouts are not drawn: build them from the phone rules in §W2.7, §W3.1, §W3.2, §W3.3 and §W3.4. Where a mockup differs from this file or the PRD, this file and the PRD win (see the mockups README).

1. Where To Buy: all shops (before search)
2. Type-ahead open
3. Town results with filters
4. State results grouped by town
5. Town empty with state fallback, and nothing found
6. Admin: outlet list
7. Admin: add/edit outlet with preview
8. Admin: hide dialog and history
9. Admin: towns

### W6. New styles awaiting approval

Like Phase 1 (§9, DES-03), each style the website does not already have needs the owner's approval before launch. These are **Pending**:

| # | Extension | Where |
|---|---|---|
| P2-1 | Search card under the title in the About Us style top, with the pill Search button, and the ringed photo (approved by the owner, 6 December 2026: "okay build this") | §W2.1 |
| P2-2 | Type-ahead suggestion panel | §W2.2 |
| P2-3 | Place chips and filter chips (selected: brown with a tick) | §W2.3, §W2.4 |
| P2-4 | Outlet card in the site's Card and WhyCard look with the 80px pin circle and type badge; yellow "Charis distributor" badge (approved by the owner, 6 December 2026: "okay build this") | §W2.5 |
| P2-5 | Get directions as the site's `about__button` pill (approved by the owner, 6 December 2026: "okay build this"; the WhatsApp button was removed the same day) | §W2.5 |
| P2-6 | Cream notice panel for empty and fallback states | §W2.6 |
| P2-7 | Grey placeholder cards while loading | §W2.6 |
| P2-8 | Admin outlet status badges (Published, Draft, Hidden) | §W3.1 |
| P2-9 | Admin form with sticky live preview | §W3.2 |
| P2-10 | Withdrawn 6 December 2026: the card shows no email or website | §W2.5 |

The canvas dates from 3 December 2026. None of these styles has a recorded approval yet; when the owner approves one, its row says so with the date.

#### W6.1 Built differently in step 2 (owner to accept or ask for the change)

The admin screens (PR #24) differ from §W3 in these places. Each still works at 375px with nothing hidden; the owner accepts each one or asks for it before launch.

| # | Design says | Built | Where |
|---|---|---|---|
| S2-1 | On phone, the list filters fold behind a Filters button | State, Town and Type selects are always shown, stacked | §W2.7, §W3.1 |
| S2-2 | On phone, a Preview button opens the card | The preview card sits below the form | §W3.2 |
| S2-3 | Towns grouped by state; other names added as chips with Enter | One list sorted by state then name; other names typed with commas | §W3.4 |
| S2-4 | Close account stays disabled until a shops choice is made | Pressing it without a choice shows the error beside the choice, as every other admin form does | §W3.4a |
| S2-5 | Hidden badge brown on cream with an eye-off icon | Hidden uses the existing closed-state badge until P2-8 is approved | §W3.1 |
| S2-6 | Hide from website stays disabled until a reason is chosen | Pressing it without a reason shows "Choose a reason." beside the choices | §W3.2 |
| S2-7 | "This outlet was deleted by someone else." with a link back; "This outlet has changed. Reload to see it." | The same answers are shared with Phase 1 screens, so they read "This no longer exists. Someone may have deleted it. Nothing was saved." and "This has changed since you opened it. Reload to see it. Nothing was changed."; a deleted outlet page links back to the list | §W3.2 |
| S2-8 | Products listed with photo thumbnails | Products listed by name | §W3.2 |
| S2-9 | Side navigation with sub-items All outlets, Towns, Outlet types | An Outlets link in the staff bar, with Towns and Outlet types buttons on the list | §W3.1 |
| S2-10 | History uses the shared Timeline component | History is a plain dated list in the same style as other admin histories | §W3.3 |
| S2-11 | Town is a searchable select | Town is a plain select, filtered to the chosen state | §W3.2 |
| S2-12 | "+ Add town" opens a side panel | Adding or editing a town opens a panel above the list on the same page | §W3.4 |
| S2-13 | Delete draft is a footer text button with Cancel / Delete draft | Delete draft is its own section with a red button and Go back / Yes, delete draft, like other admin deletes | §W3.2 |
| S2-14 | Hide from website and the stale-save notice are dialogs | Hide is a section with the reasons and a confirm step; the stale notice is a panel at the top of the form | §W3.2 |
| S2-15 | The reopen dialog lists the shops hidden at close | The list sits on the distributor page above Reopen, each with Publish on website | §W3.4a |
| S2-16 | Lock icon on Internal note; retired types greyed | The label says "staff only, never shown on the website"; retired types say "Retired" in text | §W3.2, §W3.5 |
| S2-17 | Answer wording is for outlets only | The not_found and wrong_status words are shared, so Phase 1 screens (catalogue, orders, payments, delivery) also show "This no longer exists. Someone may have deleted it." instead of "We couldn't reach Charis" when a record has gone | §W3.2 |
| S2-18 | Other hide reasons carry the word Other | A shop hidden with Other shows "Hidden: Other: <the typed words>" in the list and on the outlet, so staff can tell a typed reason from a listed one. The outlet page also shows the hide reason next to the Hidden badge | §W3.1, §W3.2 |
| S2-19 | Desktop outlet list is a table with columns (Name / branch, Type, Town, Status, Last change) | Stacked cards at every width, showing the same fields | §W3.1 |
| S2-20 | Status filter is a select ("Status ▾") | Status is a row of buttons: All, Published, Draft, Hidden; the counts above it follow the search and the other filters | §W3.1 |
| S2-21 | Town other names shown as small chips | Shown as text ("Also: PH, PHC"), with a count of shops not published next to the published count | §W3.4 |
| S2-22 | "Missing:" flags on drafts | Shown on every outlet that is not published, so a hidden outlet also shows what would stop it going back on the website | §W3.1 |
| S2-23 | (no words given for success) | After Publish: "Published." After Hide: "Hidden from the website." The status badge changes too. Words about Where To Buy timing are left out until the website (step 3) is released | §W3.2 |
| S2-24 | Retire only | A retired type shows **Bring back**, which offers it for new outlets again (a type retired by mistake can be undone without a database edit) | §W3.5 |
| S2-25 | The "No suggestions for '…'. Press Search to see where Charis is sold." row is a message only | Tapping or clicking the row runs the search, as Search would. At 375px the suggestion list covers the Search button, so the row is the way to search without closing the list first (website step 3) | §W2.2 |
| S2-26 | "max 6 rows"; up to 3 shops follow the places | When more than 6 rows match, the rows are shared out in turn between towns, states, neighbourhoods and shops, so a matching neighbourhood or shop is never pushed out by many towns (added to §W2.2; website step 3) | §W2.2 |

S2-25 and S2-26 were accepted by the owner on 5 December 2026.

---

## Part S: Supermarkets and distributor earnings

Covers the staff admin's Supermarkets section and the distributor portal's My supermarkets and Payouts. Built as Phase 3. Its sections are numbered §S1, §S2 and so on; a § number with no letter is a core section of this document.

**Draft v17** | 6 December 2026 (v17: the supermarket's order number (LPO) on New order, the order page and the Orders list and search; "Download receipt" on the order page once the invoice is paid in full; "Charis TIN (optional)" in Settings, General, owner, 6 December 2026, §S2.1, §S2.2, §S2.3, §S2.7; v16: the supermarket money fixes, owner, 6 December 2026: "Record a further payment", the distributor reason only when the order has a distributor, and "I paid a different account"; v15: the portal review fixes, owner, 6 December 2026: the dashboard "Supermarket earnings" card, "Due to you" as the net, with "due, less owed back" under it, the payout account card only for linked distributors and hidden behind "Change payout account" once saved, the shop filter as pill buttons, error states instead of ₦0, and a part-settled void shown plainly, §S3; v14: the order page's Invoice section (out-of-date copies, written-off orders, PDF file missing), the Statement tab's columns, balances in words, print and CSV, no staff-only reasons, owner, 6 December 2026; v13: the owner's decisions of 6 December 2026: the Void panel's two choices, "Settle outside the site" for a due share or a held adjustment, "Undo settlement" on the order page, and the portal's "Settled outside the site" words, §S2.3, §S2.6, §S3.1, §S3.2; v12: the owner's answer of 6 December 2026: the Void tick is "{name} did not receive this money" with new guidance, and the settle warning says the whole payout is locked; v11: the owner's answers of 6 December 2026: Void again needs a tick, Settled by hand says "This cannot be undone." and blocks voids and corrections with a message beside the action, the typed payout account is kept as it is typed for 1 hour on the device; v10: the owner's follow-up decisions of 5 December 2026: Void with a reason only, a correction with no share points to Void, Settled by hand, voided payouts and the method in the portal, a typed payout account kept through a password reset; v9: the owner's decisions on the build review of PR #27: adjustments can be unticked to record money already sent, payout methods include cash and cheque; v8: simplified with the owner on 5 December 2026, matching PRD v10 and ARCHITECTURE v8; v2–v7 applied six reviews of PR #26)

This describes each screen for Phase 3: the new **Supermarkets** section in the staff admin, and the new **My supermarkets** and **Payouts** pages in the distributor portal. Clickable mockups: https://claude.ai/artifact/6wCSFywfQk2ANGhgonDL6F (two pages: Staff admin and Distributor portal). A snapshot is saved in `docs/mockups/supermarkets/`.

Example figures in this document and the mockups (prices, quantities, delivery charges) are made up. The shop names are from Where To Buy.

---

### S1. Look and shared parts

- **Staff admin** keeps the Phase 1 look exactly as §8 sets it: yellow "CHARIS STAFF AREA" strip, brown bar, `--surface-alt` page, white panels with 1px `--border`, radius 20px (`--radius-lg`), 24px padding and no shadow, dense tables, field text 16px, Nunito throughout. The mockups' grey `#F1F1EF`, 15px panels and 15px fields are not used.
- **Portal** keeps the Phase 1 portal look: white and cream pages, roomy cards (`--radius-xl`, `--shadow-card`), one clear next step per screen.
- **Money** uses the shared formatter (`Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' })`, CLAUDE.md), right-aligned in tables, with tabular figures (`font-variant-numeric: tabular-nums`). Figures in this document leave out the kobo for reading.
- **Status badges.** Every badge uses one of the styles in docs/DESIGN.md "Status styles" (background, text, border and icon from that table); no other style is used, and the cream-and-clock "Payment under review" style is **not** used for supermarket money, so it keeps meaning only a distributor receipt under review. Two badges sit side by side on every supermarket order:

| Delivery | docs/DESIGN.md style |
|---|---|
| Invoiced | Awaiting payment |
| Delivery date set (with the date) | Ready for delivery |
| Delivery date passed (beside it) | Overdue |
| Delivered | Delivered / Done |
| Cancelled | Cancelled |

| Payment | docs/DESIGN.md style |
|---|---|
| Unpaid | Awaiting payment |
| Part paid ("Part paid · ₦142,000 to pay") | Awaiting payment |
| Paid (also overpaid) | Payment confirmed |
| Written off | Payment needs attention, word "Written off" |
| Cancelled | none (the delivery badge says it) |

"Charis owes ₦X" is not a badge: as docs/DESIGN.md says, balances are text. It is bold `--text-strong` text in the Money panel of the order and the account.

| Distributor share (admin words) | docs/DESIGN.md style |
|---|---|
| Pending | Awaiting payment |
| Due | Payment confirmed, word "Due" |
| Paid out | Delivered / Done, word "Paid out" |
| Adjusted (below zero) | Payment needs attention: "Adjusted · −₦4,000 next payout" |
| Due again after a payout (above zero) | Payment confirmed: "Due · +₦2,000" |
| Nothing (cancelled or ₦0) | Awaiting payment, word "No share" |
| Forfeited | Awaiting payment style, with the word "Forfeited" and the cause (never the Cancelled style, so it is not read as a cancelled order), with the cause: "Forfeited (account closed)", "Forfeited (branch unlinked)" or "Forfeited (debt written off)" |

All colours are tokens from docs/DESIGN.md; no new values. docs/DESIGN.md's rule that "Part paid" and "Paid" never appear on screen is about distributor invoices; supermarket orders use these words on screen because supermarkets pay after delivery and there is no receipt review.

- **Confirmations** (approved by the owner on 5 Dec 2026, so docs/DESIGN.md's confirmation row gains these). Phase 3 uses the docs/DESIGN.md in-place, two-step confirmation (not a dialog) for: issue a changed invoice, issue an updated copy, cancel, mark delivered, undo a delivery, record or void a return, correct or remove a payment, refund, apply credit, void a refund or a credit move, write off or undo a write-off, record, correct or void a payout, trust a new phone, restore shares, change a delivery charge or a branch's distributor, remove a branch, close or reopen an account, set or correct a delivery date. ARCHITECTURE §4.2's list of actions with lasting effect gains the same list. Forms that collect several fields first (mark delivered, record payment, record return, record payout, change order) open as a panel on the page, and their final button then shows the in-place confirmation. Recording an exact payment follows Phase 1: guarded by empty fields and the bank or cheque tick, with no extra confirmation. Where this document says "dialog", read this panel.
- **Phone width.** Every admin and portal screen works at 375px with no sideways scrolling, as docs/DESIGN.md requires; tables become cards at ≤649px. At phone width every form panel (new order, mark delivered, record payment, record payout, account form) is one column: fields full width, money summary above the final button, ticks full width with their whole sentence, and the final button full width.
- **Panels.** Where this document says "yellow-tint panel", use the docs/DESIGN.md waiting panel (`--charis-cream`, 1px `--charis-gold` border); no other panel style is added.

- **Reasons.** Short delivery and return have two fields: "Reason (staff only)" and "Reason shown to the distributor if this reduces their share" (filled with a plain suggestion such as "Return of 1 carton, Oats Cereal Mix"). Other reasons are staff only.
- Stale save: "Changed by … at …, reload" with the typed values listed, as in Phase 1 and 2.

### S2. Staff admin

Add **Supermarkets** to the main links in the brown bar after **Outlets** (§8), opening a section with its own links: **Orders**, **Accounts**, **Who owes us** and **Distributor payouts** (on phones they sit above the page, as the Settings section links do). The admin home gains: the figures **Owed by supermarkets** (delivered, unpaid), **Owed to distributors (due)** and **To deliver this week**; and the queue tiles listed in ARCHITECTURE §S11 (one list, with the tile names there), each in the docs/DESIGN.md queue style with its count, the age of the oldest item and a link.

#### S2.1 Orders (`/supermarkets/orders`)

```
Supermarket orders                                         [ + New order ]
[To deliver 4] [Delivered, not paid 7] [Complete] [Written off] [Cancelled] [All]

[Search account, branch, invoice, LPO…]  [State ▾]  [Distributor ▾]  [Date ▾]

┌───────────────┬────────────────────────────┬────────────┬───────────────┬───────────────┬──────────┐
│ Invoice       │ Account · branch           │ Delivery   │ Payment       │ Invoice total │ Share    │
├───────────────┼────────────────────────────┼────────────┼───────────────┼───────────────┼──────────┤
│ CHR-INV-00456 │ Wide Choice Supermarket    │ Delivered  │ Part paid     │ ₦342,000      │ ₦47,000  │
│               │ Ada-George Road · Ade Foods│ 2 Dec      │ ₦142,000 to pay│              │ Pending  │
└───────────────┴────────────────────────────┴────────────┴───────────────┴───────────────┴──────────┘
```

- Tabs show counts. "To deliver" is sorted by delivery date, then orders with no date, and shows each branch's street address and phone (a column on desktop, lines on the phone card). "Delivered, not paid" is sorted by delivery date, oldest first, with "23 days" under the date.
- The share column is empty for a branch with no distributor.
- An order with an LPO number shows "LPO {number}" under the invoice number, and the search finds orders by it (owner, 6 December 2026).
- Phone (≤649px): rows become cards with the two badges on top, then the account and branch, the amounts, and the next action as a button.

#### S2.2 New order (`/supermarkets/orders/new`)

Two columns on desktop: **form** (about 60%) and a sticky **summary** (right). On phone the summary sits at the bottom above the save button.

Form panels:

1. **Who** — Account (searchable select: name or `CHR-S-` reference), then Branch (that account's branches, with town). Under the branch, one line: "Earns on orders: **Ade Foods Ventures** (CHR-D-00123)" or "No distributor. Charis keeps all the margin and carries the whole delivery charge." If the branch's distributor is closed: "Ade Foods Ventures's account is closed, so this order earns no share. Link another distributor or none on the account page." A branch whose outlet has no street address or phone cannot be chosen, with the reason.
2. **Products** — one row per line: Product and size (select, only variants with a supermarket price), Quantity (whole number, at least 1), Price (read only, from the price list, with "Supermarket price list" under it), Line total. "+ Add product". A line with no supermarket price can't be chosen; the select says "(no supermarket price)".
3. **Supermarket's order number (LPO)** — optional text field, help "Optional. As the supermarket wrote it, up to 60 characters. It prints on the invoice."; more than 60 characters shows "No more than 60 characters." beside the field (owner, 6 December 2026).
4. **Delivery charge** — "Delivery charge (Charis's cost, not on the invoice)" in naira, optional: left empty it is saved as ₦0, with help "Optional. Charis's cost, not on the invoice. Leave it empty if delivery costs Charis nothing." (owner, 29 December 2026). For a linked branch, "Distributor carries" with the suggested half filled in, and a hint showing the limit: "Up to ₦10,000 (the charge) and no more than their margin, ₦60,000."
- **Unsaved order kept** (owner, 29 December 2026): what staff type on New order is kept in that browser as they type, one per staff member, for 30 days, through a refresh, leaving the page, a failed save or a sign-out. A line at the top says "What you type here is kept on this computer until you save, so you can leave and come back.", or, when a kept order is shown, "Your unsaved order from {time} is back.", with a Start again link that empties the form. It is removed when the invoice is issued. Nothing reaches the database before Save and issue invoice, and other staff do not see it.

Summary panel:

```
Invoice to Wide Choice Supermarket (head office)
Deliver to Ada-George Road, Port Harcourt

Goods                            ₦390,000
Invoice total                    ₦390,000
─────────────────────────────────────────
Distributor margin                ₦60,000
Their part of delivery            −₦5,000
Distributor share                 ₦55,000   (Ade Foods Ventures)
Charis carries of delivery         ₦5,000

[  Save and issue invoice  ●]   (pill CTA)
```

- Everything recalculates as staff type. The figures are a preview; the database works them out again on save (PRD §S10).
- Save opens the confirmation, then goes to the order page with "Invoice CHR-INV-00456 issued."

#### S2.3 Order page (`/supermarkets/orders/:id`)

Header: invoice number (h1), the two badges, account and branch (links), "Entered 1 Dec by Ada O.", and "LPO number: {number}" or "LPO number: None". An **Add LPO number** (or **Change LPO number**) panel, offered unless the order is cancelled or written off, has the same field as New order, the line "The invoice copy already issued does not change. After saving, issue an updated copy below before sending it." and "Save LPO number"; an empty field clears it (owner, 6 December 2026).

**Next step bar** under the header: one pill CTA for the most likely next action, other actions as outlined buttons.

| Delivery status | Main action | Other actions |
|---|---|---|
| Invoiced | Set delivery date | Mark delivered (sets the delivery date to the day delivered; **Decision**, 5 Dec 2026, build review), Change order, Record payment, Cancel |
| Delivery date set | Mark delivered | Correct date, Change order, Record payment, Cancel |
| Delivered, not paid | Record payment | Record return, Undo delivery, Issue updated copy |
| Complete | — | Record return, Issue updated copy, Record a further payment (when the supermarket sends more money; it becomes credit, (owner, 6 December 2026)); if Charis owes credit: Refund credit, Apply credit to another order |
| Delivered, not paid (any age) | — | also **Write off debt** (reason; "Ade Foods Ventures will not be paid on this order.") |
| Written off | — | Undo write-off |
| Cancelled | — | Download the ₦0 "Cancelled" invoice to send |

Change order is not offered once any money is recorded on the order ("Money has been recorded on this order. Put extra goods on a new order."). Cancel is not offered after delivery. Change delivery charge is not offered once the share is paid out.

Panels below (two columns on desktop, one on phone):

- **Lines** — product, ordered, delivered, price, line total; replaced lines struck through only in the invoice history.
- **Money** — Invoice total (current version), Received, Refunded, Credit moved, Balance, written as "Wide Choice owes ₦142,000" or "Charis owes Wide Choice ₦8,000 (credit). Refund it, or apply it to another order." Payments, refunds and credit moves listed under it: date, method, reference, amount, who recorded it, with Correct or Remove.
- **Invoice** — current version with "Download PDF" and "Issue updated copy", and "Earlier versions (2)" opening a list with reasons, each marked Replaced and not downloadable. When Charis's bank account changed and money is owed, Download is replaced by "Issue an updated copy before sending: the bank account on this one is no longer used." When money has been received since the copy was issued, Download is replaced by "Issue an updated copy before sending: this one shows ₦X received, and ₦Y has been received now.", and "Next step: Issue updated copy" opens. While the order is written off, Download is replaced by "This order's debt is written off, so no invoice copy can be sent. Undo the write-off to send one." When the LPO number changed since the copy was issued, Download is replaced by "Issue an updated copy before sending: this one shows LPO number {old}, and the order now has {new}." and "Next step: Issue updated copy" opens. Once the invoice is paid in full, a **Download receipt** button saves "Receipt-CHR-INV-….pdf" for staff to send. It is not shown while anything is owed or for an overpaid, cancelled or written-off order. A paid order with a refund or credit moved out says "No receipt for this order: money was refunded or moved out of it.", and a paid order whose LPO number changed says "Issue an updated copy first: the LPO number changed since this invoice was issued." (owner, 6 December 2026). A "PDF file missing" panel (reason, then "Make the PDF again") makes a lost file again from the saved version; a missing file on Download says "This PDF file is missing. Use PDF file missing below to make it again." (owner, 6 December 2026)
- **Delivery** — date set, delivered on, received by.
- **Distributor share** — distributor (link to their admin page), margin, their part of the delivery charge with "Change", share, status badge, and the payout it was in. For no distributor: "No distributor on this order." While a share is due or an adjustment is held, a **Settle outside the site** panel (**Decision**, owner, 6 December 2026, replacing "Settled by hand"): for a due share "Use this when {name} was paid this share another way, or the share was waived."; for an adjustment "Use this when the adjustment was settled outside the site, for example paid back, or waived because no later payout covered it."; a required "Note (staff only)"; a warning that names what will happen ("{name}'s share of ₦8,000 is marked settled outside the site. It no longer shows as due to them, and it leaves the payouts and the due figures." or "The ₦4,000 adjustment is marked settled outside the site. It no longer comes off a payout, and it leaves the payouts figures.", then "While it is settled, this order cannot be cancelled or have its delivery charge changed, its returns cannot be voided, and no payout it is in can be voided or corrected. You can undo the settlement on this page."); and the destructive in-place confirmation "Mark settled outside the site" / "Yes, it is settled". Each settlement is then listed: "Share of ₦8,000 settled outside the site on 6 Dec: {note}" (or "Adjustment of …"), with an **Undo settlement of ₦8,000** panel: "Reason (staff only)", a warning ("The ₦8,000 counts as not paid again: it can show as due to {name} again." or "The ₦4,000 adjustment is held again and comes off a later payout.", then "The settlement stays in the history, marked undone.", and always "{name} is not emailed about this."; for a settlement made by a "got this money" void it also says "The payout dated 1 Dec will show to {name} as voided, with its reason ("{reason}")." and ends "{name} is not emailed about this, so tell them.") and the destructive confirmation "Undo settlement" / "Yes, undo it". An undone settlement stays listed with "Undone on 6 Dec: {reason}". The share status badge reads "Settled outside the site" for a share only settled, and "Paid out, part settled outside the site" when part was also paid out (also in the Orders list and on the distributor page). While a settlement is active, each return shows, in place of Void return, "This order has a settlement outside the site, so this return cannot be voided. Undo the settlement first (under Distributor share).", and Cancel and the delivery charge's Change are not offered.
- **Delivery charge** — shown on every order, linked or not: "Delivery charge (Charis's cost, not on the invoice) ₦10,000", and for a linked order "Distributor carries ₦5,000", with **Change delivery charge**: a panel with the charge, the part (linked orders only, "Up to ₦10,000 and no more than their margin"), the reasons and the in-place confirmation.
- **History** — the shared Timeline component.

Dialogs:

- **Set or correct delivery date** — date picker from today; reason required when correcting.
- **Mark delivered** — Delivered on (not in the future), Received by, then a table of lines with "Ordered" and an editable "Delivered" (filled with the ordered quantity). When any is lower, a waiting panel: "The invoice will change from ₦390,000 to ₦342,000. The distributor's share will change from ₦55,000 to ₦47,000." Two reasons are then required: the staff reason, and "Reason the distributor sees" (shown in their portal). On an order with no distributor, only the staff reason is asked (owner, 6 December 2026).
- **Record payment** — a line at the top (not offered on a cancelled order): "Record a payment only once the money has arrived. A cheque once it has cleared." Method (Bank transfer, Cash, Cheque as three large radio cards), Date, Amount (starts empty). For a cheque, the drawer bank and the cheque number (required; the same cheque already recorded shows the other order) and a required tick "This cheque has cleared". For a transfer: Bank reference, "Amount on the bank statement" (shown when it differs from the amount), "This transfer also paid another order" (opens a search of orders, distributor or supermarket, and a reason), and the tick "I checked the bank and this money has arrived"; "No reference on the bank line" opens Payer's name, Statement line and Reason, as in Phase 1. Note. A reference already used shows the other order and asks for the "also paid" choice. Below the amount, live: "After this: Paid" or "After this: ₦42,000 still to pay". When it makes the order paid: "Ade Foods Ventures's share of ₦47,000 becomes due."
- **Record return** — line, quantity (no more than delivered less returned), reason and distributor reason (the distributor reason only when the order has a distributor, (owner, 6 December 2026)). Shows the new invoice total and share. If the share was already paid out: "₦4,000 will be taken off Ade Foods Ventures's next payout."
- **Void return** — beside each recorded return in the Lines panel and the history: reason, in-place confirmation. Shows the new invoice total and share.
- **Apply credit** — choose another unpaid order of the same account, amount (up to the credit and what that order owes), reason.
- **Change order** (before delivery and before any money is recorded) — the same line editor as New order, with a reason. Each line has **Remove** (the line is taken off). Lines already on the order show "Price on this order" (their copied price); a newly added line shows the current list price with "Supermarket price list".
- **Cancel** (before delivery) — reason. If money was received (paid in advance), it says "₦X received will be refunded" and asks for the refund date, a note and the required tick "I have sent this money back"; the cancel and the refund are recorded together. If credit was applied from another order: "Undo the applied credit first." The order then shows its ₦0 version, which can be downloaded ("Cancelled. Nothing is owed. Do not pay the earlier invoice.") so staff can send it.
- **Refund credit** — amount (at most the credit, filled with it), refund date (not in the future), note, reason, and the required tick "I have sent this money back", with the in-place confirmation.

#### S2.4 Accounts (`/supermarkets/accounts`, `/supermarkets/accounts/:id`)

Title "Supermarkets that buy from Charis" (owner, 12 December 2026). The line "A supermarket is a shop in Outlets. To bill a shop already there, open it in Outlets and tick Buys from Charis." and **+ Add a supermarket** (to `/outlets/new?type=supermarket`). List: Name and reference, Billing ("Head office pays · 2 branches" or "Branch pays"), Town and state, Owes, Last order, Active or Closed. There is no new-account form: `/supermarkets/accounts/new` redirects to `/outlets/new?type=supermarket`.

Account page:

- Header: name (h1), reference `CHR-S-00012` with copy button, billing badge, "Owes ₦142,000".
- **Details** panel: billing contact, phone, email, billing address and state, internal note (lock icon, "staff only"). No Edit: billing details are changed on a shop's outlet page.
- **Shops** tab, "Shops billed here", with the line "To add a shop, change billing details or stop a shop buying from Charis, open the shop in Outlets.": each shop (outlet name and branch label, linking to its outlet), town, "On Where To Buy: Published / Draft / Hidden", orders, owed, and **Earns on orders** (distributor name, "None", or "{name}: account closed, link another") with "Change". There is no Add branch and no Remove branch here (owner, 12 December 2026). Each past unlink of a shop is listed with its own **Restore shares** ("Unlinked from Ade Foods Ventures on 3 Dec: restore the 3 shares, ₦41,000, it forfeited", reason required).
- Changing a branch's distributor opens a dialog: pick an approved distributor or None, reason, and "New orders earn for the distributor you choose. Ade Foods Ventures's 3 unpaid shares on this branch, ₦41,000, are forfeited to Charis. Shares already paid out are not affected."
- Header actions: **Close account** (reason, in-place confirmation; refused with the reasons listed: "2 orders not complete · ₦8,000 credit held") and, on a closed account, **Reopen account**.
- **Statement** tab: date, what (Invoice CHR-INV-00456, Invoice CHR-INV-00456 revised (version 2), Invoice CHR-INV-00456 cancelled, nothing owed, Payment, Refund, Credit applied, Written off), invoice, branch (its label), reference ("Transfer FT...", "Cheque 123", "Cash"), charge (a reduction reads "Credit ₦X"), payment, running balance in words ("₦X owed", "₦X credit"). No staff-only reasons appear. "Print statement" prints only the statement with the account, reference, period and date printed; "Download statement (CSV)" saves the same rows (owner, 6 December 2026). Every invoice is on it from when it is issued. Filter by date range. Opening line "Balance brought forward" when filtered. The header shows three labelled figures: "Delivered, unpaid ₦Y" (what Who owes us counts), "Charis owes ₦Z (credit)" and "Balance ₦X" (the statement's closing balance, including invoices not yet delivered).
- **Orders** tab: the order list filtered to this account.

New or edit account: replaced on 12 December 2026 (owner). There is no account form; the billing details are entered on a shop's outlet page (§W3.2).

#### S2.5 Who owes us (`/supermarkets/owed`)

```
Who owes us                              Total owed by supermarkets ₦628,000
[State ▾] [Distributor ▾]

┌───────────────────────────┬───────────┬──────────────┬───────────────────────┐
│ Account                   │ Owes      │ Unpaid       │ Oldest unpaid delivery│
├───────────────────────────┼───────────┼──────────────┼───────────────────────┤
│ Kitchen World             │ ₦486,000  │ 3 invoices   │ 4 Nov · 30 days       │
│ Wide Choice Supermarket   │ ₦142,000  │ 1 invoice    │ 2 Dec · 2 days        │
└───────────────────────────┴───────────┴──────────────┴───────────────────────┘
```

Sorted by oldest unpaid delivery. No colours for age, no overdue words (PRD §S6.1). Each row expands to its unpaid invoices with "Record payment". The account's phone is shown in the expanded row so staff can call.

#### S2.6 Distributor payouts (`/supermarkets/payouts`)

List: distributor, linked branches, Due, Pending, Adjustments, **Payable now** (due less adjustments, never below zero), last payout, and a warning chip "Payout account changed 3 Dec" or "Phone changed 3 Dec" when either changed since the last payout. Closed distributors are not listed; their forfeited shares show on their admin page.

Payout page (`/supermarkets/payouts/:distributorId`):

- **Payout account** panel (read only): bank, account name, account number in full (staff need it to pay), each with the Phase 1 copy button labelled with what it copies, and "Entered by the distributor on 3 Dec". If it changed since the last payout, a waiting panel: "This account was changed on 3 Dec. The last payout went to GTBank ••••4821. Confirm the new one by phone before paying." If there is none: "Ade Foods Ventures hasn't added a payout account. They add it in the portal under Profile. If you have already paid, type the account you sent it to." with Bank, Account name and Account number fields. When an account is saved, the panel also offers "I paid a different account", which shows the same three fields for the account the money actually went to (owner, 6 December 2026).
- **Shares due** table with a tick per row (all ticked to start): invoice, account and branch, delivered, invoice total, share.
- **Adjustments** table with a tick per row (all ticked to start): invoice, distributor reason ("Return of 1 carton, Oats Cereal Mix, on CHR-INV-00419"), amount (negative). "Adjustments come off this payout. Untick one only if the money was already sent without it; it stays owed for a later payout." (**Decision**, 5 Dec 2026, build review)
- Running total: "Payout: ₦28,000 − ₦4,000 = ₦24,000", with a copy button on the amount.
- **Record payout** panel: date, method (bank transfer, cash or cheque; **Decision**, 5 Dec 2026, build review), reference, a required **Number you called** field (empty to start, never pre-filled) and the tick "I phoned Ade Foods Ventures on {that number} and confirmed this account." The trusted number is shown above it: "Call 0803 123 4567 (the number Charis trusts)." If the portal phone differs, a waiting panel: "Their phone was changed on 3 Dec to 0812 555 0000. Call the trusted number, not the new one. If they really have a new phone, check it another way and use Trust new number." **Trust new number** opens a panel: the new number, how it was checked (radio: called the trusted number, in person, by video), a reason; "We'll email them that Charis will now call this number." The payout is recorded whatever number was called (**Decision**, 5 Dec 2026): the money has already gone.
- Recording happens after paying: the panel says "Pay from the bank first, then record exactly what you sent." If the account changed after the call, the record still saves, marked "Account changed after the call". Pill CTA **Record payout of ₦24,000**. Above the record panel: "Last recorded payout to Ade Foods Ventures: 3 Dec, ₦24,000. Check the bank before sending again."
- Below: earlier payouts, each showing its method ("Bank transfer to GTBank ••••4821", "Cash" or "Cheque"), with **Correct** (amount lines, where setting a share's amount to 0 takes it off this payout and it becomes due again, date, method, reference, reason; in-place confirmation; the original stays listed with a "Corrected" badge and the correction's reason; the badge comes from the payout that corrects it) and **Void** (**Decision**, owner, 6 December 2026, "Void, then choose", replacing the tick): the panel says "Void takes this payout record off. Choose what happened to this money." and adds "If an order is in two payouts, void the one {name} did not get before the one they got.", and shows two radio choices under "What happened to this money?": "{name} did not get this money" ("It never went out, or it went to someone else (recover that outside the site). Their shares become due again and can go in a later payout. We'll email them.") and "{name} got this money; the record was wrong" ("For example the payout was recorded twice. The payout record is removed, and its shares stay settled outside the site, so they are never owed again. No email is sent."). No choice shows "Choose what happened to this money." beside the choices. The field is "Reason (the distributor sees this)". The destructive in-place confirmation names what will happen: for "did not get", "It stays listed as voided, with your reason. Its shares become due again and can go in a later payout. Shares of a closed or unlinked distributor stay forfeited. We'll email {name}."; for "got", "The payout record of ₦X is removed. {name} got this money, so its shares stay settled outside the site and are never owed again. Each order shows the settlement, which can be undone there. No email is sent." A voided payout stays in the list with a "Voided" badge (the Cancelled status style) and its reason (**Decision**, owner, 5 December 2026), or "Voided: they kept the money" with its reason ("Voided: they kept part of it" once some of its settlements are undone; a plain "Voided" once all are). A payout covering an order with an active settlement shows, in place of Correct and Void, "An order in this payout has a settlement outside the site, so this payout cannot be corrected or voided. To change it, first undo the settlement on the order page:" with a link to each of its orders.
- If a correction would leave no share (every share set to 0, or only adjustments left), each share's amount field shows, beside it, "No share is left on this payout. To take the whole payout off, void it instead (below)." and the correction cannot be confirmed (**Decision**, owner, 5 December 2026).
- Under the adjustments: "Settled one outside the site? Open its order and use Settle outside the site:" with a link to each order.
- **A closed distributor** is not in the payouts list. If Charis pays one anyway outside the app, staff record it from their admin page (Supermarkets tab, **Record a payout already sent**), with the same panel.
- **No trusted number yet** (distributors approved before this phase): a waiting panel: "Charis hasn't confirmed a number for Ade Foods Ventures yet. Check their number another way and use Trust number." Staff can still record a payout already sent.
- **Payout check** — on the Payouts page, "Record this week's check": period, number of payouts matched, and a note of any bank debit with no payout (record it as a payout, or follow it up by hand). The admin home tile shows it overdue after 7 days.

#### S2.7 Settings: prices and Charis TIN

Settings, General gains **Charis TIN (optional)** under RC number, with the help "Printed on supermarket invoices and receipts when it is filled in. Leave it empty to leave it off. Invoices already issued keep what they show." A change shows in Change history as "Charis TIN" (owner, 6 December 2026).

The Phase 1 price table gains a **Supermarket price** column beside **Distributor price**, and a **Margin** column (supermarket − distributor) for reading. A row where the margin is zero or less shows a warning icon and "Distributors earn nothing on this product."

**Built (owner, 6 December 2026: "price screen for distributor and supermarket should be together").** Settings › Prices (`/settings/prices`) is the one price screen: one row per product size, with Sold per, Distributor price, Supermarket price and a read-only Margin. Each price keeps its own Save, version check and change history: the mockup's single "Save prices" button with an old and new preview was replaced by one Save per price, matching the existing screens. The Margin and its warning use saved prices only, floored at ₦0.00 as in the mockup; while a typed price differs from the saved one, a line under it shows "After you save: ₦X". Settings › Products keeps the sizes, units, minimums, steps, availability and delivery restrictions, and links to Prices. The old `/supermarkets/prices` address opens Settings › Prices.

#### S2.8 Distributor admin page

The Phase 1 distributor page gains a **Supermarkets** tab: linked branches, shares by status, payouts, and the payout account (read only, with when it was last changed).

The Supermarkets tab also has **Record a payout already sent** (for a closed distributor, §S2.6). After a reopen it shows **Restore shares** for each close ("Shares forfeited when this account closed on 3 Dec: 4, ₦61,000; and 2 orders entered while it was closed"). The panel lists those 2 orders, each with "Their part of delivery" starting empty for staff to type (₦0 or more, at most the charge and the margin), and a reason. The confirmation lists the orders and their parts, and the restore is refused if the orders to give back differ from that list (owner, 6 December 2026).

### S3. Distributor portal

Add **My supermarkets** and **Payouts** to the portal nav for approved distributors with at least one linked branch or share (PRD AC-37.1). The payout account card lives on the Profile page only, and shows only for those distributors (owner, 6 December 2026).

**Dashboard card (owner, 6 December 2026).** For the same distributors the dashboard shows a **Supermarket earnings** card above "What needs doing", with a "See My supermarkets" link: "Due to you: ₦24,000 (2 orders)", the net as on the "Due to you" card, with "₦28,000 due, less ₦4,000 owed back" under it when something is owed back, otherwise "Nothing is due to you right now."; the "Add your payout account under Profile so Charis can pay you." panel only when the net is above ₦0 and no account is saved (also on My supermarkets and Payouts); and "Charis pays your share into your payout account once the supermarket has paid its invoice in full. Charis will phone you to confirm this account before paying." The same sentence replaces the line under the totals on My supermarkets. Counts use the singular for one ("1 order", "1 payout"), and a branch named like its account is named once ("REVIEW Mart, Rumuola").

#### S3.1 My supermarkets (`/supermarkets`)

```
My supermarkets
Shops Charis supplies through you, and what you earn

┌ Waiting for the supermarket ┐ ┌──── Due to you ────┐ ┌──── Paid to you ────┐
│ ₦89,000                 │ │ ₦28,000            │ │ ₦310,000            │
│ 4 orders                │ │ 2 orders           │ │ 6 payouts           │
└─────────────────────────┘ └────────────────────┘ └─────────────────────┘
Charis pays your share once the supermarket has paid its invoice in full.

Your shops
[Wide Choice Supermarket · Ada-George Road · Port Harcourt · 4 orders] …

Orders
┌───────────────┬──────────────────────────┬────────────┬───────────┬──────────┬──────────┬────────────┐
│ Invoice       │ Shop                     │ Delivered  │ Payment   │ Margin   │ Delivery │ Your share │
│ CHR-INV-00456 │ Wide Choice, Ada-George  │ 2 Dec      │ Part paid │ ₦52,000  │ −₦5,000  │ ₦47,000    │
│               │                          │            │           │          │          │ Waiting    │
└───────────────┴──────────────────────────┴────────────┴───────────┴──────────┴──────────┴────────────┘
```

- The three totals are cards in the portal style; on phone they stack. **"Due to you" shows the net (owner, 6 December 2026): "'Due to you' shows ₦0 (what Charis will pay), with '₦50 due, less ₦80 owed back' under it. Matches the email and your rule never to show we owe when we don't."** The big figure is what Charis will pay, the shares due less adjustments still owed back, never below ₦0 ("₦24,000"), with the order count, and "₦28,000 due, less ₦4,000 owed back" under it only when something is owed back. This replaces the earlier "You'll receive ₦24,000 next payout" line.
- The "Your part of delivery" figure is shown as at most the margin; when the part entered was larger, the row says "limited to your margin" and the share is ₦0.
- Share status words in the portal are plainer than in the admin (the portal words below; **No share** for a cancelled or ₦0 order; **Due to you again: +₦2,000** when a share grew after a payout): **Waiting for the supermarket to pay** (pending), **Due to you** (due), **Paid on 6 Dec** (paid out; with ". Adjustment of ₦4,000 settled outside the site" once staff settled a held adjustment, **Decision**, owner, 5 December 2026), **Settled outside the site: ₦8,000** (a share settled outside the site, owner, 6 December 2026; never "Due to you"; after "Paid on 6 Dec. " when part was also paid out), **Adjusted: −₦4,000 off your next payout** (adjusted, on the order it came from, with the distributor reason), **Not paid: your account was closed**, **Not paid: this shop is no longer linked to you** or **Not paid: the supermarket did not pay** (forfeited, by cause).
- Under **Paid to you**, when any share is settled outside the site: "Also ₦8,000 settled outside the site".
- When the net due is above ₦0 (owner, 6 December 2026) and no payout account is saved, a waiting panel on My supermarkets and Payouts: "Add your payout account under Profile so Charis can pay you." with a link.
- The invoice total is shown on the order's expanded row with the payment status (PRD AC-37.2). No supermarket phone, email, payment references or internal notes (AC-37.3).
- A shop filter narrows the orders. Its chips are the portal's pill filter buttons (the same as the Orders and Products filters: 44px, brown when chosen), and long shop names wrap (owner, 6 December 2026).
- Each total waits for its own data: if loading it fails, the card shows the error with Try again, never ₦0 or an empty list (owner, 6 December 2026). The same holds on Payouts.
- Empty state: "No orders yet. Charis will show orders here when it delivers to a shop linked to you."

#### S3.2 Payouts (`/supermarkets/payouts`)

A list of payout cards: date, amount, reference, how it was paid ("Bank transfer to GTBank ••••4821", "Cash" or "Cheque"), and a "What this covered" disclosure listing the orders and any adjustments with their reasons ("Return of 1 carton, Oats Cereal Mix, on CHR-INV-00419: −₦4,000").

Below them, when there are any, **Voided payouts** (**Decision**, owner, 5 December 2026): "Charis withdrew these payouts. The shares they covered are shown again under My supermarkets." Each card shows the amount struck through, the date, a "Voided" badge (Cancelled style), the reference, how it was paid, and "Reason: {the reason staff gave}".

Above the voided payouts, when there are any, **Settled outside the site** (owner, 6 December 2026): "Charis settled these with you another way. They are not due to you, and nothing comes off a payout for them." Each card shows "Share of ₦8,000" (or "Adjustment of ₦4,000") with the invoice number and branch, and "Settled outside the site on 6 Dec", plus ". This was recorded as a payout dated 1 Dec" when it came from a payout voided because the distributor got the money (that payout is not listed as voided while all its shares stay settled; once any is undone it is listed as voided, while some stay settled, its amount is not struck through and it says "₦8,000 of this is still settled outside the site (listed above), so only the rest is shown again under My supermarkets.", or "Part of this payout is still settled outside the site (listed above), so only the rest is shown again under My supermarkets." when only adjustments stay settled (owner, 6 December 2026)). The staff note is never shown.

#### S3.3 Profile: payout account

A new card on the Profile page:

- Bank (select of Nigerian banks), Account name, Account number (10 digits, numeric keyboard on phone).
- Help text: "Charis pays your earnings into this account. Before paying, Charis phones you on the number you gave when you joined (or the one you've confirmed with Charis since) to check it."
- Saving first asks the distributor to sign in again with their password (the portal has no Google sign-in; **Decision**, 5 Dec 2026, build review); what they typed is kept through the sign-in. If Google sign-in is ever turned on, a distributor who signed up with Google and has no password is told: "Set a password first with Forgot password on the sign-in page, then save." Then a confirmation repeats the details. If the sign-in is more than 10 minutes old by the time they confirm: "Sign in again to save this. What you typed is kept." Afterwards: "Payout account saved. We've emailed you to confirm the change." Changing the phone on the Profile page asks them to sign in again in the same way.
- **Forgot the password** (**Decision**, owner, 5 December 2026): the sign-in-again step has a "Forgot it? Email me a reset link" button (not a link away from the page). It says "We've emailed a reset link to {email}. Open it on this device and set a new password: what you typed here is kept for up to 1 hour from when you started typing." **Decision (owner, 6 December 2026):** what is typed is kept on this device as it is typed, for at most 1 hour from the first keystroke, never on the server before Save, so an ended session, a sign-out in another tab or a reset does not lose it. When Profile opens with a kept copy, the form is filled in (with the sign-in-again step open if it was open), under "We kept the payout account you were typing on this device. Check it, then save it." After a new password is saved, the portal opens Profile when the person's own kept copy exists. The copy is cleared on Save, Go back and sign-out.
- Shows "Last changed 3 Dec 2026".
- Once an account is saved, the bank form is hidden; a **Change payout account** button opens it, and Go back closes it again. A kept copy opens it (owner, 6 December 2026).
- The phone form's sign-in-again step has the same "Forgot it? Email me a reset link" button, with "We've emailed a reset link to {email}. Open it, set a new password, then change your phone number again." (owner, 6 December 2026).
- After a **phone change** on the Profile page: "Charis will keep calling your previous number until our team has checked this new one. We'll email you when it's confirmed." While that is unconfirmed and something is due, My supermarkets shows the same line in a waiting panel.

### S4. Accessibility checklist for this phase

- Every amount that changes as staff type is in an `aria-live="polite"` region (summary panel, payment "After this" line).
- Badges are text plus colour, never colour alone.
- Tables have header cells and captions; on phone they become cards with the same labels.
- The phone-confirmation tick is a real checkbox with the full sentence as its label.
- Radio cards (billing, payment method) are real radio inputs with visible focus.
- No white text on yellow; amounts and statuses at least `--text-body`.

### S5. Mockups

On the canvas linked at the top, saved in `docs/mockups/supermarkets/` (the README there lists each file). The mockups were drawn before v2 of this document: where they differ (colours, the adjustment tick, the payout account on the Payouts page, the phone warning, the record-payment fields, labels), this document wins. The account form, prices column and distributor admin tab are drawn too.

| Screen | Canvas page |
|---|---|
| Supermarket orders list (interactive tabs) | Staff admin |
| Supermarket accounts list | Staff admin |
| Distributor payouts list | Staff admin |
| New order with live summary (interactive) | Staff admin |
| Order page with mark delivered and record payment (interactive) | Staff admin |
| Account page: branches and statement | Staff admin |
| Who owes us | Staff admin |
| Distributor payout with phone confirmation (interactive) | Staff admin |
| Order page on a phone | Staff admin |
| My supermarkets (desktop, shop filter interactive) | Distributor portal |
| Payouts and payout account (interactive) | Distributor portal |
| My supermarkets on a phone | Distributor portal |
| Account form, prices column, distributor admin tab | Staff admin |

Not drawn, following the patterns above: the admin home queue tiles, Write off debt, Trust new number, Restore forfeited shares (on the distributor admin page: "Shares forfeited when this account closed on 3 Dec: 4, ₦61,000" with Restore, reason required) and the close dialog's forfeit preview ("Closing forfeits 4 unpaid shares, ₦61,000. They stay Charis's unless restored.").

---

## Part F: For distributors, For supermarkets and Ask Charis

Covers the website's For distributors and For supermarkets pages, Ask Charis on every website page, and the staff admin's Website answers section. Built as Phase 4. Its sections are numbered §F1, §F2 and so on; a § number with no letter is a core section of this document.

**Draft v21** | 6 December 2026 (v21: the Distributors limit message and Topic help. v20: the long-number message names dates. v19: about 90 days; the 500-row list. v18: the privacy line's "clearly" marked as the team's; the website tokens become global. v17: the plain price refusal; the box line says "can't answer clearly". v16: the list shows texts first asked in the last 90 days. v15: readable small labels; Did you mean offers Contact us; the menu-fit fallback; the price refusal (since made plain again, v17). v14: the button's lift clears the main button in view; clearer suggested-order help. v13: the overlap rule names each page's main buttons; the two ways to earn stack below 1025px; animation listed per page; a confirm before using a colleague's version. v12: product tiles slide in whole (owner's "scroll this from left"); the Questions section appears only once loaded; px spacing, not vh. v11: the menu measured before merging (owner); the phone box closes on in-site links; two more admin messages. v10: the phone menu below 1025px (owner); no Restore this version; a "Looking for shops…" line. v9: the header checked at every width the inline menu shows; the price answer's buttons; the fallback and one-shop states; where a refused restore says so. v8: no shop-name state; every page button counts for the overlap check; restore a version from History. v7: the page top described as new; the overlap check moved to PR 3. v6: the Ask Charis button never covers a page button; loading and refresh states; How supplying works as numbered steps. v5: Who can apply gains the approval step; Our products reuses the products scroller; refused saves keep what was typed. v4: after the third review round: no new header styles; sign in in the footer from launch; reduced-motion rule with `!important`; per-page animation of step circles; a visible label in Ask Charis; admin wording for every refusal. v3: the header menu gains Distributors and Supermarkets (owner, 6 December 2026); reduced motion by CSS as PR #49; Ask Charis box sizes, states and pills settled after the second review round. v2: after the five-reviewer review; the owner approved the new styles in §F6, kept the header menu, and chose the privacy line; Where To Buy's top moved to its own restyle, PR #49)

Every colour and size below is a `docs/DESIGN.md` token (on the website these are declared on `:root` from PR 1, moved from Where To Buy's `.whereTo` block with the same values) unless it is listed in §F6, *New styles* (approved by the owner, 6 December 2026).

---

### F1. What to keep from the website

- Header, menu, footer and fonts as on the other website pages, with the menu and footer links in §F2.4. Nunito everywhere.
- **The About Us page's look for every page top** (owner, 6 December 2026: "i dont like this headers with the images on where to buy and distributor etc.. it should look like about us.. with the scrolling effects and all.."). No cream band and no product pictures in the corners. Instead, as `apps/website/src/components/AboutUs`: a large Nunito 900 64px title in `--text-strong` at the top left (left margin 10%, 80px below the header), the lead text in 18px `--text-body` under it, the page's buttons under that, and a large photo on the right (about 40% wide). Below 1025px (phones and tablets, as §F2.2) the photo comes first, centred, then the title (40px) and text.
- **Animation: selective, "be smart with it"** (owner, 6 December 2026: "what i meant is that not everything on the page should be animated.. pictures can be animated and buttons.. texts dont animate.. except its text that look like designs.. we just ahve to be smart with it").

  | Animates | Effect |
  |---|---|
  | Pictures: the page-top photo, and the picture in the "Already sold near you" band on For supermarkets | `fade-up` (rises 100px and fades in) |
  | The "Our products" tiles on For supermarkets | `fade-right` (slide in from the left, 100px), 100ms apart (owner, 6 December 2026: "scroll this from left") |
  | The Become a distributor button next to "Ready to start?" (the closing band only) | `fade-up` (owner, 6 December 2026: "this one should be animated the on next to Ready to start?") |
  | Buttons and button-links: on For distributors the hero's Distributor sign in; on For supermarkets the hero's and the closing Contact us about stocking Charis, and Find shops on Where To Buy | `fade-up` |
  | Text that is a design element: the yellow numbered step circles on For distributors (not the "How supplying works" steps on For supermarkets, which never move), the yellow icon circles on the cards, the round "or" | `zoom-in` (grows from 60% and fades in) |
  | Design box made of words: the "How you earn" formula card | `fade-up` |

  **Never animated:** headings, paragraphs, step text, question rows, card text, shop names and addresses, the "How supplying works" steps on For supermarkets, numbers and all (owner, 6 December 2026: "this should not be animatec"), the "Do one, or do both. It's up to you." line (owner, 6 December 2026: "this should not be animated"), the Call or message Charis button, and the Become a distributor buttons except the one next to "Ready to start?" (owner, 6 December 2026: "thi should not be animated Call or message Charis", "this should not be animated Become a distributor"), the header, menu, footer and the Ask Charis button. Strength as About Us: AOS defaults, 100px travel, 800ms, ease (owner, 6 December 2026: "the animations are not as strong as the about page"). Each animated item plays as it comes into view (10% showing) and again when the visitor scrolls back down to it (AOS `once: false`); only lists of like items (the For distributors step circles, the product tiles) are 100ms apart. Uses the site's existing AOS (`useAos()`); no new library. Reduced motion turns it off with the rule the Where To Buy restyle (PR #49) ships, scoped to each page and with `!important` because AOS's own selectors are stronger: `@media (prefers-reduced-motion: reduce) { .distributorsPage [data-aos] { opacity: 1 !important; transform: none !important; transition: none !important } }`, and the same for `.supermarketsPage`.
- Headings, one size per level as on About Us and the mockups: the page title 64px Nunito 900; a big section heading under a small label 64px 700 (`about__headerText`); a centred section heading 46px 600 (`why__header`); a plain section title 40px 700; all `--text-strong`, no bar under them, and on phones 30px.
- Brown primary buttons (`--charis-brown`, white text, `--radius-pill`) and outlined secondary buttons (1px `--charis-brown`, brown text), at least 44px tall.
- The yellow icon circles (`--charis-yellow` circle, `--text-strong` icon), never white text on yellow.
- Product pictures already in `apps/website/src/assets` (Syrup, Oats, Multigrain, Wholemeal, Dates) until Charis supplies new photos (PRD Q7).

### F2. Website pages

#### F2.1 Shared page layout (desktop, ≥1025px)

- **Generous space between blocks, as the other pages** (owner, 6 December 2026: "we do not have enough space on the page after a block the next block comes too close not like other pages.."). The product pages leave 200px above and below each content block, Home gives its About section nearly a full screen, and About Us steps its blocks well apart. These pages use **220px between sections on desktop and 140px on phones**, 200px between the page top and the first section, and 180px before the footer. On Where To Buy, 200px between the search card and the results (owner asked twice for more space, 6 December 2026: "more space").
- Section titles, cards, margins, widths and the closing block come from the website's own components in §F2.1a; §F2.1a wins over any size elsewhere in this document. Section titles never animate (§F1).
- Body text 18px `--text-body`, lines at most 680px wide.
- Numbered steps: a 40px `--charis-yellow` circle with the number in Nunito 900 `--text-strong`, then a 20px Nunito 700 step title and 16px body. Steps in a row of three on desktop (wrapping to a second row), stacked on phones.

#### F2.1a Built from the website's own components (owner, 6 December 2026)

The owner: "use the same type of grids labels and frames used in the other pages on the website and this is meant to be responsive.. it looks like yours is drawn across the whole screen follow the designs used in the other pages =.. in home, our products about us.. do not use where to buy..". So both pages are made of the patterns Home, Our Products and About Us already use, ideally the same React components and CSS, not new look-alikes:

| Use on the new pages | Website source to reuse | What it looks like |
|---|---|---|
| Page top | new, built on `AboutUs`'s type and photo placement (title left, photo right); its own `data-aos` on text is not reused | 64px Nunito 900 title, a small label above it, lead text, buttons; ringed photo |
| Small label over a big heading ("For distributors", "Getting started", "Earn as the middleman", "Already in stores") | `About` (`about__headerLearn` 18px 700, but in `#696666` on the new pages (About's `#CAC3AB` is 1.8:1 on white, below AA; the team's choice) over `about__headerText` 64px 700) | |
| Centred section heading ("Two ways to earn with Charis", "Who can apply", "Questions", "Our products", "How supplying works") | `Why` (`why__header`, 46px 600) and `ProductsScroller` (`productsScroller__headerText`) | |
| The two ways to earn; How supplying works (numbered: a yellow number circle in place of the icon, as the mockup) | `WhyCard` (360 by 340, 40px radius, 1px `#DCDCDC` border, 100px yellow circle on top, centred 24px title, 16px line) | the "or" circle sits between the two cards |
| How it works steps | `Card` (360 wide, 40px radius, the site's soft shadow), with a yellow number circle in place of the product picture | `cards`: flex wrap, space-around, side margins 100px |
| Earn by introducing supermarkets; Sold near you | `About` band (full-width `#FFF6D6`, picture or card on one side, label, heading and text on the other) | the formula card takes the picture's place on For distributors |
| Our products (For supermarkets) | `ProductsScroller` (46px heading, round yellow arrow, a row of product cards that scrolls sideways) | the same product cards and pictures |
| Buttons | `about__button` (brown pill with a yellow circle icon) and `contact__button` (yellow pill with a white circle) | |
| Closing call to action ("Ready to start?", "Interested? Tell us about your store.") | `Contact` block (brown, 40px radius, 58px white text, yellow pill button) | |
| Margins and phones | the site's 100px side margins on desktop, 48px under 1025px, 20px and stacked under 650px (the site's 649px breakpoint) | one responsive layout, never drawn across the whole screen; content stops at 1440px |

Where To Buy is **not** a pattern for these pages. In the mockups the desktop and phone frames of each page are the same responsive file.

**Animation when reusing.** Some of these components carry their own `data-aos` today: `ProductsScroller`'s heading (`fade-right`), `WhyCard` (`flip-right` on the whole card), `Card` (`fade-up` on the whole card) and the `About` section (`fade-up-left`). On the new pages use their markup and CSS, but only §F1's items animate: the heading and whole cards stay still (except the Our products tiles, which slide in whole from the left, §F1), and the icon circle, picture or button inside them carries the animation. Do this with a prop or a page-level wrapper, without changing how Home, Our Products and About Us animate.

#### F2.2 For distributors (`/distributors`)

Order and wording from PRD FR-40.

| Section | Desktop (1025px and wider) | Phone and tablet (below 1025px) |
|---|---|---|
| Page top (About Us style, §F1) | Title "Become a Charis distributor" 64px Nunito 900 on the left, lead text 18px with "or" in bold (PRD FR-40), two buttons side by side: **Become a distributor** (brown) and **Distributor sign in** (outlined). On the right the father-and-son photo (`apps/website/src/assets/About.png`) cropped into the same yellow-ringed circle as For supermarkets (22px `--charis-yellow` ring, white gap, thin outer ring), fading up | Photo circle first (260px), then title 40px, text, buttons full width and stacked |
| Two ways to earn | Below 1025px the two cards stack, with the "or" circle between them, as on phones. From 1025px: two equal cards side by side (yellow icon circle: `BsBoxSeam`, `FaHandshake`; a 14px uppercase "Way 1" / "Way 2" label; a 24px title; body; a "Read more" link to its section below), with a 56px brown circle reading "or" in `--charis-yellow` Nunito 900 between them. Under them a cream pill, 20px Nunito 700, "Do one, or do both. It's up to you." | Cards stacked with the "or" circle (48px) centred between them; the pill below |
| How it works | Six numbered steps, three per row | Stacked list |
| Earn by introducing supermarkets | Two columns: steps on the left; on the right a cream card "How you earn" in plain words, no formula and no numbers (owner, 6 December 2026: "this is bloody to hard to read for a website", "makes no sense"): "The supermarket pays more than you would. You keep the difference on every item." then "Your share of the delivery charge comes out of it." and "No difference, no earnings. Returned items reduce what you earn." Button **Call or message Charis** (outlined) | One column; the card after the steps |
| Who can apply | "Anyone can become a Charis distributor. Apply, and once Charis approves you, all you need to do is order and pay, or introduce us to a supermarket." in a slim white card with a yellow left border (4px) | Same |
| Questions | Accordion: each question a 20px Nunito 700 button with a chevron; the answer 16px below; buttons from the answer at the end. Live from the answers list (PRD FR-40, AC-40.3); the whole section, heading included, appears only once the answers have loaded (nothing, not even a placeholder, before), and is left out when there are none or they can't load | Same, full width |
| Closing band | "Ready to start?" with **Become a distributor** | Button full width |


#### F2.3 For supermarkets (`/supermarkets`)

Order and wording from PRD FR-41.

| Section | Desktop | Phone |
|---|---|---|
| Page top (About Us style, §F1) | Title "Stock Charis Foods in your store" on the left, lead text, one brown button **Contact us about stocking Charis**. On the right the family breakfast photo (`HomeImage2.png`) cropped into a circle with a 22px `--charis-yellow` ring and a thin outer ring, as About Us's photo | Photo circle first (260px), then title 40px, text, button full width |
| Our products | The site's `ProductsScroller` (§F2.1a): a row of the five product cards that scrolls sideways inside itself, each linking to its product page | Same; only the row scrolls, never the page (AC-41.3) |
| How supplying works | Four numbered steps in a row | Stacked |
| Already sold near you | The About band: a picture on one side (it fades up, §F1), one line and an outlined **Find shops on Where To Buy** button on the other | Picture above, button full width |
| Closing band | "Interested? Tell us about your store." with the brown Contact button | Full width |

#### F2.4 Menu and footer

> **Superseded (6 and 7 December 2026):** the website menu and footer are now core §4 (the dropdown menu with each product page, and the five-column footer). The lines below are the Phase 4 history.

- **Header menu** (owner, 6 December 2026: "it should be distributor and supermarkets there thats it"): Home, Our Products, About Us, Where To Buy, **Distributors**, **Supermarkets**, then the Get In Touch button, with no sign-in link and no Become a distributor (PR #49 removes it). The menu keeps its existing sizes and styles (no new underline or font size); below 1025px the phone menu lists the items in the same order. With seven items the full menu shows from 1025px up and the phone menu (☰) below 1025px (owner, 6 December 2026, "Phone menu below 1025px"; only the menu rules move from Header.css's 649px block to 1024px; the logo size, width, padding and margin stay as they are), so PR 1 checks the phone menu at 375, 650, 768 and 1024px and measures the full menu at 1025, 1280, 1440 and 1920px; if the seven items don't fit on one line at any of those, the phone menu's breakpoint moves up to the narrowest width where they fit (menu rules only), and the screenshots go on PR 1 for the owner (the team's choice under the owner's later "answer all your own questions", replacing "Measure first, then ask"). Built in PR 1 at 1200px (`MENU_BREAKPOINT`), because the seven items don't fit on one line at 1025px.
- **Footer: the website's existing footer** (`apps/website/src/components/Footer`; owner, 6 December 2026: "use the correct footer"): logo, "Charis Foods" and "Functional and wholesome foods."; Discover (the five products); Company; Social (yellow round Instagram, Facebook and Twitter icons); and the copyright line. The one change: Company becomes About Us, Blog, Where To Buy, **Distributors** (to `/distributors`), **Supermarkets** (to `/supermarkets`), Become a distributor (still the portal register page), Contact Us, in the same link style, and from launch step 9 **Distributor sign in** (the portal sign-in page) after Become a distributor. No new footer column.

### F3. Ask Charis

#### F3.1 The button

- The website's pill button, as `about__button`: brown (`--charis-brown`) with a 48px `--charis-yellow` circle holding a brown speech-bubble icon, and the words "Ask Charis" in white Nunito 700 16px. Fixed bottom right, 28px from the edges, with the site's soft shadow. On phones (under 650px) only the round icon shows, 16px from the edges. It never animates. While the box is open the same pill shows an X and the word "Close" (owner, 6 December 2026: "what about the chat", after the page rebuild in the site's own style; the button was missing from the rebuilt pages).
- Accessible name "Ask Charis, open questions". Focus ring as every button (2px `--charis-brown`, 2px offset; on brown, the ring is `--charis-yellow`).
- On phones it sits above the browser's bottom bar (`env(safe-area-inset-bottom)` added). It never covers a page's main button (PRD FR-43). The main buttons carry `data-bottom-cta`: on For distributors the hero's Become a distributor and Distributor sign in and the closing Become a distributor; on For supermarkets the hero's and the closing Contact us about stocking Charis; on Contact, Send for each form; on Where To Buy, Search; on Home and About Us, the hero buttons. While one is in view (an IntersectionObserver) the button moves up just enough to clear every one in view that it would overlap (at least 72px, with no transition, so it is in place on the next frame), and on phones the two new pages' closing blocks also leave 96px below their button. PR 3 (which builds the button) tests at 375px, sweeping the scroll in steps of 20px or less past each `data-bottom-cta`, that, once each step has settled (two animation frames), the button's box never meets it. Other buttons, such as Where To Buy's wrapped town chips, may sit under it briefly as the visitor scrolls.

#### F3.2 The box (desktop)

- **Website look** (6 December 2026), matching the mockups.
- A panel 380px wide, up to 600px tall (never taller than the window minus 48px), anchored bottom right above the button; white, the site's 40px corners, `--shadow-card`.
- **Header**: 56px, `--charis-brown` background, white Nunito 700 18px "Ask Charis", the Charis logo mark in a white circle at the left, a white X button (44px target) at the right, accessible name "Close Ask Charis".
- **Conversation**: scrolls; 16px padding.
  - Charis's messages: left, `--charis-cream` background, `--text-strong` 16px, 24px radius with the bottom-left corner 6px.
  - Visitor's messages: right, `--charis-brown` background, white 16px, bottom-right corner 6px.
  - Buttons under an answer: white pills with a 1.5px `--charis-brown` border, a 34px `--charis-yellow` circle and arrow, brown 15px Nunito 600 text, at least 44px tall, wrapping. They are outlined so they never look like the visitor's own brown messages (owner, 15 December 2026).
  - Suggested questions and "Did you mean" items: white pills (1px `#DCDCDC`, fully rounded) with a small yellow dot, one per line, full width, left-aligned text, at least 44px tall.
  - A live shops answer shows up to three small rows (shop name 16px bold, area and town 14px `--text-body`) inside the message, then **See all shops**.
- **Typing area**: pinned to the bottom, 1px `--border` top line; a visible label "Type your question" (13px Nunito 700, `--text-strong`) above a 16px text field, placeholder "e.g. How do I become a distributor?" in `--text-body`; a 46px `--charis-yellow` round Send button with a dark arrow (like the products scroller's arrow), accessible name "Send".
- A small line under the field, 13px `--text-body`: "Answers come from Charis. Ask Charis is not a person. Questions we can't answer clearly are kept for about 90 days to improve our answers. Don't include personal details." (owner, 6 December 2026, with "clearly" and "about" added by the team, PRD §F11).

#### F3.3 The box (phone, ≤649px)

- Opens full screen (fixed, `100dvh`), header as desktop, conversation fills the space, typing area pinned to the bottom above the keyboard.
- The page behind does not scroll while it is open; closing returns to the same scroll position. A button or link in the box that opens another page of the site closes the box (the conversation is kept).

#### F3.4 States

| State | What shows |
|---|---|
| First open | Greeting, then "Popular questions" and up to 6 suggested questions (the heading is left out when none is suggested) |
| Loading answers | Three grey bars in place of the suggestions for up to 8 seconds, then the suggestions or, if the answers haven't arrived or failed, the can't-load state. A question sent meanwhile shows under it with "Loading answers…" and is answered when they arrive. A failed later refresh keeps the answers already loaded |
| Answer | The question (right), the answer (left), its buttons |
| Did you mean | "Did you mean:", up to 3 question pills, and **Contact us** |
| Price question | Fixed price answer (PRD FR-44) with **Become a distributor**, **Distributor sign in** and **Contact us about stocking Charis** |
| Live shops | "There are 9 shops that sell Charis Foods in Port Harcourt, Rivers.", three shop rows, **See all shops** |
| Live shops, one | "There is 1 shop that sells Charis Foods in …", one row, **See all shops** |
| Live shops, state instead | "We don't have shops in Ikeja yet. There are 4 in Lagos State.", up to 3 rows, **See all shops** |
| Shops lookup failed | "Couldn't look up shops right now." with **See all shops** (to Where To Buy on that place); nothing is recorded |
| Looking for shops | "Looking for shops…" under the question while the shop search runs (at most 8 seconds) |
| Live shops, none | "We don't have shops in Kano State yet." with **Contact us** and **Become a distributor** |
| Live shops, more than one place | "Surulere matches more than one place. See them on Where To Buy." with **See all shops** |
| Answer no longer there | A pressed pill whose answer was switched off: "That answer isn't available any more." with **See common questions** |
| Live products | The "What products do you make?" answer's own text, then the product names as pills linking to each product page (`show_products`) |
| No match | "Sorry, I don't have an answer for that yet." with **Contact us** and **See common questions** |
| Can't load | "Ask Charis isn't available right now." with **Try again** and **Contact us**; Try again, or opening the box again, tries once more |
| Empty Send | Nothing is sent; the field shows "Type a question first." under it |

#### F3.5 Behaviour

- Opening moves focus to the text field; Escape or X closes and returns focus to the button.
- The conversation (`role="log"`, `aria-live="polite"`) announces each new Charis message.
- A suggested or "Did you mean" pill shows its own answer directly, without matching its words again; pressed twice, it shows the answer twice.
- No typing indicator delay: answers appear at once (no pretend "thinking").
- Motion: the panel fades and rises 8px in 150ms; none when the visitor prefers reduced motion.

### F4. Staff admin: Website answers

Admin layout as every section (yellow staff strip, brown bar, grey work surface; §8). New menu item **Website answers** after Outlets.

#### F4.1 List (`/website-answers`)

- Title "Website answers", an **Add answer** brown button, and a **Questions with no answer (12)** link.
- Filters: Topic (select), Show (All, On, Off, Suggested), search "Search questions and answers" (matches the main question, other ways and the answer text; Show Suggested lists only answers that are on).
- Table: Main question, Topic, Suggested (shows "Suggested 1" to "Suggested 6" in order, only for answers that are on), Status (On / Off badge, the existing neutral and success badge styles), Last changed. Click a row to edit.
- Phone: rows become cards with the same fields.

#### F4.2 Add / edit (`/website-answers/new`, `/website-answers/:id`)

Two columns on desktop, form left about 60%, **live preview** right (the box's message bubble and buttons as the visitor sees them). On phone one column, preview behind a **Preview** button (as Phase 2's outlet form).

Form, in order:
1. **Main question** (text field, counter "84 / 120").
2. **Other ways people ask** (one per line in a text area, help "Up to 10, one per line. For example, on two lines: become a distributor / how to join" (a comma does not split phrases)).
3. **Answer** (text area, counter "/ 600", help "Plain text. No prices, no phone or bank numbers (write dates with the month as a word). Use the buttons below for links.").
4. **Buttons** (two selects, each with "None" and the fixed list from PRD FR-45).
5. **Topic** (select, with no topic chosen on a new answer; help "Up to 6 answers that are on can be Distributors. They show on the For distributors page.").
6. **Show as a suggested question** (tick) and **Order** (number, shown only when ticked; help "Up to 6 suggested questions show when the box opens. When all six numbers are in use, untick another suggested answer first to free its number.").
7. **Status**: On / Off (radio). A new answer starts On and not suggested.
8. Footer bar: **Save** (brown), **Cancel**; on an existing answer also **History** (read only). After a save the form returns to the list with "Saved. Visitors see this within 10 minutes."; Cancel with unsaved changes asks "Discard what you typed?" first.

Errors beside the field, as everywhere: "Write the main question", "Don't put prices on the website.", "Don't put bank account or phone numbers here, and write dates with the month as a word. Bank details come only from the invoice.", "Another answer already has this question.", "Only 6 answers can be suggested. Untick one first.", "That number is used by another suggested answer. Untick it first, or choose a number nobody uses.", "Order must be 1 to 6.", "The For distributors page shows at most 6 answers. Switch one off or choose another topic." (beside Topic), "Each way of asking needs a real word, not just words like 'how do I'." (and beside Main question: "The main question needs a real word, not just words like 'how do I'.") (beside the field holding it), "Keep each way of asking to 2 to 80 characters.", "Up to 10 ways of asking.", "Keep the answer to 600 characters.", "Keep the main question to 3 to 120 characters.", "Write the answer.", "Choose two different buttons, or None for one.", "Choose a topic."; anything else: "That didn't save. Try again." A refused save always keeps everything typed in the form. Above the form when someone else saved first: "{name} changed this answer at {time}. Reload to see their change before saving yours." with **Show their version** (opens it beside the form without clearing what was typed) and **Use their version** (replaces the form, after a confirm: "Replace what you typed with their version?").

#### F4.3 Questions with no answer (`/website-answers/unanswered`)

- Empty states: the answers list with no match for its filters shows "No answers match.", and this list with nothing kept shows "No questions waiting." Write an answer on a row that has gone shows "That question has already been cleared." and returns to the list.
- Table: What visitors typed, Times asked, Last asked; sorted by times asked, most first, then newest last asked; the 500 most asked show, with "Showing the 500 most asked" when more are kept. Only texts first asked in the last 90 days show.
- Each row: **Write an answer** (opens Add answer with the text in Main question, cut to 120 characters; saving removes the row) and **Dismiss** (a plain text link, set apart from the Write an answer button). Above the table, **Dismiss all** with a choice of All, Older than 1 day, Older than 7 days or Older than 30 days (Older than 30 days chosen to start with), and a confirm that names the choice ("Dismiss every question last asked 7 days ago or more? This can't be undone.", or "Dismiss every question in the list? This can't be undone." for All), then "Dismissed {n} questions." with the number the function returns.
- A note at the top: "Hidden after 90 days and then deleted. Only the typed words are kept, nothing about the visitor." and the count "{n} of 5,000 kept". When 5,000 are kept, a yellow notice: "The list is full, so new questions aren't being kept. Dismiss old ones to make room."

### F5. Accessibility checklist for this phase

- One `h1` per page; sections use `h2`; accordion questions are buttons with `aria-expanded`.
- Every button and link in the page's own content and in Ask Charis at least 44px tall on phones (the shared header and footer stay as on the other pages); text never below 16px in fields.
- Ask Charis: keyboard only works end to end; `role="dialog"` with `aria-modal="true"` on phones only (full screen); on desktop a non-modal `role="complementary"` region labelled "Ask Charis" so the page stays usable; new messages announced through `role="log"`.
- Colour contrast AA; no meaning by colour alone.
- Reduced motion respected.
- Pages tested at 375px and 1440px, explicitly headless, with no side scroll.

### F6. New styles (approved by the owner, 6 December 2026)

| # | Style | Where |
|---|---|---|
| P4-1 | The new page top for For distributors and For supermarkets, as drawn on the canvas: About Us's title and photo placement, plus a small label, the page's buttons and the yellow-ringed photo, which About Us does not have | §F1 |
| P4-2 | Numbered step circles (yellow, number in Nunito 900) | §F2.1 |
| P4-3 | Cream "How you earn" formula card | §F2.2 |
| P4-4 | Slim card with a 4px yellow left border | §F2.2 |
| P4-5 | FAQ accordion | §F2.2 |
| P4-5a | "Two ways to earn" cards with the round "or" between them | §F2.2 |
| P4-6 | Withdrawn 6 December 2026: the existing footer is used unchanged | §F2.4 |
| P4-7 | Ask Charis button (brown pill with a yellow circle; round icon on phones) | §F3.1 |
| P4-8 | Ask Charis panel, message bubbles and pills | §F3.2 |
| P4-9 | Admin Website answers screens with live preview | §F4 |

### F7. Mockups

`docs/mockups/for-pages/` holds the screens, saved from the Claude Design canvas "Charis Phase 4: Distributors, Supermarkets, Ask Charis". Its README lists each screen. Where a mockup and this document differ, this document wins on wording and behaviour, and the mockup on layout. The pictures, shop names and counts in the mockups are examples.

---

## Part R: Business records

Covers the staff admin's Business records section (expenses, salaries, loans, machinery, owner money, other income, monthly reports). Built as Phase 5. Its sections are numbered §R1, §R2 and so on; a § number with no letter is a core section of this document.

**Draft v23** | 6 December 2026 (v23: review round 23 of PR #52: a voided loan's page, the Send it again button, switched-off payees on edit, no future salary month; v22: review round 22 of PR #52: the loan fee hint; v21: review round 21 of PR #52: the salary link filter, Save blocked by a refused file, the staff lender words; v20: review round 20 of PR #52: figure lists, salary month chip, staff not lenders, empty and key words; v19: review round 19 of PR #52: the second-salary buttons, the lock success words; v18: review round 18 of PR #52: what a row says with no note, the locked lender field; v17: review round 16 of PR #52: an unanswered request reopens as it was, missing files on open, interest part required, method on Edit loan, void and record again pointers; v16: review round 15 of PR #52: the payouts help line covers all three by-hand cases, the Months CSV; v15: review round 14 of PR #52: a new loan's status; v14: review round 13 of PR #52: locked loans keep the repayment button, misdirected payouts; v13: review round 12 of PR #52: the salary sheet by month, loans with only voided repayments, words; v12: review round 11 of PR #52: voided rows and totals, defaults, wording; v11: review round 10 of PR #52: payee money in and out, receipt changes in the history, mockup hints; v10: review round 9 of PR #52: Entries totals of every matching row, the changed-since panel on reopened months, loans that can take a repayment, shares to one decimal, staff dates, words; v9: review round 8 of PR #52: edit fields by kind, new payees and lenders on edit, report links for loan lines, the salary-month panel, more words; v8: review round 7 of PR #52: the sales and payouts lists, the Counted column, staff payees read-only, history on loans, staff, payees and categories, locked words for new records, more words; v7: review round 6 of PR #52: CSV lists, edits keeping a switched-off category, words for new records in a locked month, the principal tile; v6: review round 5 of PR #52: voided records read-only, Lock again confirmed, the locked message on choosing a date, Save waits for uploads, phone screens keep every control, method starts empty, saved messages, payee kind change, more words; v5: review round 4 of PR #52: owner money form, typed payee suggestions, possible duplicate, row highlight colour; v4: review round 3 of PR #52: Record a repayment stays available, files on the loan page, the Loans CSV, phone cards for machinery and the pay list at 375px, the Phase 1 HEIC words, the payee kind, one row per month, buttons disabled while sending; v3: review round 2 of PR #52: the docs/DESIGN.md receipt picker, removed and missing receipts, locked loans, every editable field, salary ticks starting empty, both salary months, phone versions of every screen, decimal money fields, new payees, words; v2: the five-reviewer review of PR #52 and the owner's answers of 6 December 2026: the edit screen, every reopen listed, locked-month messages, reasons checked before the confirmation, already-paid salaries, the staff and loan forms, removing a receipt, phone cards, native date fields, receipts from camera, photos or files, the `docs/DESIGN.md` button, tab, confirmation and title styles)

This describes each screen of the new **Business records** section in the staff admin. Clickable mockups: https://claude.ai/artifact/Xc82bhkFnzuQcxycN6FnzX (one page, twelve screens; press Play on a screen marked interactive). A snapshot is saved in `docs/mockups/business-records/`. Where the mockups and this document differ, this document and `docs/DESIGN.md` win.

All names, amounts and dates in this document and the mockups are made-up examples.

---

### R1. Look and shared parts

- **Staff admin look** exactly as §8: yellow "CHARIS STAFF AREA: distributors can't see this" strip, brown bar with the logo on a white tile and the yellow "Staff admin" badge, `--surface-alt` page, white panels (1px `--border`, radius 20px (`--radius-lg`), 24px padding, no shadow), Nunito throughout, page titles 34px 900 (28px on phone screens), field text 16px, 44px controls.
- **Components** from §4: the standard button (radius 15px, 600; secondary and destructive styles), tabs and filters as 44px pills with the chosen one brown with white text, tables with 13px 700 headings, native date fields with the Lagos limits (no date after today), native checkboxes and selects.
- **Menu.** The brown bar gains **Business records** after **Supermarkets**. The section has its own links in the side nav style of Settings (44px links, the chosen one cream with brown text; on phones a select above the page): Monthly report, Entries, Salaries, Loans, Reports, Months, Categories and payees.
- **Money** uses the shared formatter (`packages/shared/lib/money.ts`), so amounts show kobo ("₦95,000.00"), right-aligned in tables, tabular figures. Money fields are text fields with `inputmode="decimal"` and "(₦)" in the label. The CSV uses the same amounts.
- **Profit and loss are words, not only colour.** A profit is `--success` text with the word "Profit"; a loss is `--error` text with the word "Loss". Net cash says "More in than out" or "More out than in".
- **Where a figure comes from.** Figures read from orders and payouts carry a small `--text-body` label "from orders" or "from Supermarkets › Distributor payouts", so nobody looks for them in Entries.
- **Status badges** use only the `docs/DESIGN.md` status styles:

| Word | Style |
|---|---|
| Month: Open | Awaiting payment |
| Month: Locked | Delivered / Done (tick) |
| Month: Reopened | Payment under review (clock) |
| Entry or loan: Voided | Cancelled (circle with ×); the row's amount is struck through and `--text-body` |
| Loan: Not repaid yet (no repayment not voided) | Awaiting payment |
| Loan: Being repaid | Awaiting payment |
| Loan: Paid off | Payment confirmed |
| Staff: On the pay list | Payment confirmed |
| Staff: Left | Awaiting payment, with the month |
| Category or payee: On | Payment confirmed |
| Category or payee: Switched off | Awaiting payment |

- **Confirmations** (to be added to §4 and §9 in the build PR, under the owner's build mandate of 6 December 2026; until then this list is the rule for Phase 5) use the `docs/DESIGN.md` in-place two-step confirmation (cream panel, radius 15px, the action named on the button, "Go back") for: void an entry, void a loan, remove a receipt, lock a month (the first time and "Lock again"), reopen a month, and record another salary for someone already paid (its buttons are "Yes, record another" and "No, untick" instead of "Go back", §R2.5). Destructive ones (void, remove) use the destructive button. Saving an entry, a loan, a repayment, an edit or the salaries is guarded by the form itself, with no extra step.
- **Reasons.** Edit, void, remove, reopen and a staff pay change ask for a reason in a labelled field. The button stays enabled; pressing it with the reason empty shows "Say why. A reason is needed." beside the field and does not move to the confirmation.
- **Voided records** are read-only: Edit, Void, Remove and the picker are disabled (shown, never hidden), with "Voided. Record it again to change it or add a receipt."
- **Locked months.** A saved record dated in a locked month (an entry, a salary, a loan or a repayment) shows the cream waiting panel "{Month} is locked. Reopen it on Months to change this entry or its receipts." ("this loan" for a loan) with a link to Months, and its Edit, Void and Remove buttons and the receipt picker are disabled (on a loan, "+ Record a repayment" stays available for a date in an open month, §R2.6) (shown, never hidden) before anything is typed. On a new entry, salary, loan or repayment the panel appears as soon as a date (or salary month) in a locked month is chosen, with the §R3 "New record dated in a locked month" words (salaries: "Refused, salary in a locked month"), and Save is disabled until the date is changed. A save that still meets a lock gets the same words. A salary needs both its salary month and its paid month open (owner, 6 December 2026).
- **Row highlight.** A chosen or hovered row uses `--charis-cream`; no other tint is added.
- **Phone forms.** Every form not drawn at phone width (record a loan, edit an entry or loan, record a repayment, the staff form) follows `PhoneRecord.dc.html`: one column, full-width fields and buttons; the build's 375px Playwright run checks each.
- **Sending.** Every button that saves is disabled while its request is sent, and a repeat of the same request returns the first result. Save entry, Save loan and Save salaries also stay disabled while any receipt is Waiting or Uploading, with "Wait for the receipts to upload.", and while any receipt row shows an error, with "Remove the file that couldn't be added, or choose another." beside the button. When a form opens and finds an earlier request that got no answer, it shows that request's values with one button, **Send it again**; it never sends new values under the old request.
- **Saved.** After a save the admin stays on the record (a new entry or loan opens its page) and sees the `docs/DESIGN.md` "Saved." panel naming what was saved: "Saved: ₦X, {what}, {date}." For a salary batch, "Saved: N salaries, total ₦X." For a lock or a reopen, the panel in §R2.8.
- **Method** starts empty on every form (no pre-chosen Cash or Transfer); the admin picks it.
- **Stale save:** "Changed by {name} at {time}. Reload to see it." in the error panel above the buttons, with the typed values kept (PRD AC-52.2).
- **Files.** The §4 **Receipt picker**: a real file input under the dashed box (`2px --text-body`, `--charis-cream-soft`, radius 20px) reading "Choose files or take a photo", with the focus ring on `:focus-within`, accepting `image/jpeg,image/png,application/pdf` with no `capture` (a phone offers the camera, photos and files); then one row per file with name, size, a state in words (Waiting, "Uploading…", Uploaded, or the error) and Remove. Up to 3 per entry or loan, 10 MB each; a HEIC photo gets the Phase 1 message: "{file} couldn't be added. Use PDF, JPG or PNG. On an iPhone, take a screenshot of the receipt and choose that." On a saved entry, a removed file leaves the list (the history names it); a file whose object is missing (the page learns this from the server when it opens) shows "File missing" in `--error` with Remove (reason needed), which frees its place. A record saved without its receipt shows the error panel "Receipt not saved. Add it again." above the picker.
- **Phone width.** Every screen works at 375px with no sideways scrolling and keeps every control of the desktop screen: the month select, search, filters, Show voided, Download CSV, the source labels ("from orders"), the "changed since locked" panel and the reopen line. The phone drawings are layout samples, not every state. Forms are one column with full-width buttons. At 649px and below, every table becomes cards and the `overflow-x` box is not used: the date and amount on top, then what, then the category and payee; report groups become one card each (`PhoneLists.dc.html`); the salary sheet becomes one card per person with the tick, name, usual pay, amount and note; categories, payees, months, one entry, one loan, the category bars, the machinery list (date, what, category, bought from, cost) and the pay list (name, role, started, usual pay, status, Edit) are drawn in `PhoneMore.dc.html`. Phone mockups are drawn at 375px.

### R2. Screens

#### R2.1 Monthly report (`/records`), `Main.dc.html`
- Opens on the last full month. Month select, the month's status badge with who locked it and when, a two-button switch **Profit** / **Cash in and out**, and **Download CSV**.
- Three figure tiles. Profit: Income, Spending (expenses, payouts and loan interest), and Profit or Loss for the month, with a line naming any machinery bought that month. Cash: Money in, Money out, and the net.
- The table lists income, then each expense group with its total and its categories under it, then distributor payouts (with any payout voided as "got this money" named) and loan interest, then the result. Every row is a link to the records behind it: entries, payments received and refunds, or payouts.
- The Loan interest and Loan repayments rows open Entries filtered to loan repayments for the month, with the Counted column showing the interest part or the whole repayment.
- When sales or payouts changed after the month was locked, a waiting panel above the table says by how much, with a link to the sales or payouts list (§R2.11). If the month was ever reopened, a line says when it was last reopened and why, with a link to Months.

#### R2.2 Entries (`/records/entries`), `Entries.dc.html`
- Filters: search, month (starting on the current month), kind (including Loan received), group or category, Show voided. A list opened from a report figure shows the figure's filter as a removable chip and has no Show voided (it never holds voided rows); a list opened from a salary save filters only by kind Salary and that salary month (no paid-month filter), shown as removable chips. A voided row, when shown, is struck through and counts ₦0.00 in every total. Totals of out and in cover every row the filters match (not only the rows on screen), the same as the CSV; opened from a report figure, the total equals that figure.
- Columns: date, what (the note; with no note, the kind name: "Expense", "Salary, {month}", "Loan repayment", "Loan received", "Other income", "Owner money in" or "Owner money out"; with group › category, the person or the lender under it; a note is optional except on Other categories), paid to or from, method, number of files, out, in. Voided rows show only when asked, with the Voided badge and the reason.
- **+ Record** and **Download CSV**. 25 rows, then "Show more". On phones, cards.
- Opened from a report figure, the list shows a **Counted** column (for the loan interest line, the interest part) and its total, which equals the figure; the CSV includes it.

#### R2.3 Record an entry (`/records/entries/new`), `RecordEntry.dc.html`
- "What is it?" pills: Expense, Other income, Loan repayment, Owner money in, Owner money out. Salaries and new loans have their own screens, linked from the page's intro.
- Fields: date paid (native date, up to today), amount (`inputmode="decimal"`), category (grouped, "Group › Category"; switched-off categories and Salaries and wages are not offered), paid to or received from (pick, or type a new name, which is created with the entry, so a retry never refuses it), method pills (Cash, Transfer, POS, Cheque), reference, note, receipts.
- Owner money in and out show no category and no payee field, with the line "Owner money has no category. It shows in the cash view only."
- Typing a payee lists the existing names that start with or contain the text, to pick; a new name is added with the entry.
- If the database answers "possible duplicate", the panel lists the matching entry (date, amount, payee, who recorded it) with a link, and a tick "This is a different payment"; Save then records it.
- A Loan repayment shows the loan (with what is still owed; voided loans are not offered) and the interest part (required, `inputmode="decimal"`, starts empty) instead of category and payee.
- Choosing an **Other** category makes the note required and says so beside it.
- As soon as a date in a locked month is chosen, the locked panel shows and Save is disabled (§R1).

#### R2.4 One entry (`/records/entries/:id`), `EntryDetail.dc.html`
- The heading is the note, or with no note the same kind name as the Entries row. The details, the note, the receipts (each opens through `get-record-file`; a missing one says "File missing"), then **Edit** and **Void**.
- **Edit** (`/records/entries/:id/edit`) shows the editable fields of the kind, each with its old value under it ("Was ₦59,000.00"): expense and other income: date, amount, category, paid to or received from (pick, or type a new name), method, reference, note; loan repayment: date, amount, interest part, method, reference, note, with the loan as fixed text ("To change the loan, void this and record it again."); salary: date, amount, method, note, with the person, the month and "Salaries and wages" as fixed text ("To change the person or month, void this and record it again."); owner money: date, amount, method, reference, note. The edit also shows the kind as fixed text ("What kind it is can't change: Expense. To change it, void this entry and record it again."), and "Why are you changing it? (needed)". Save adds a version to the history.
- **Void** opens a reason field, then the confirmation "Void ₦X for …?" with "Yes, void it" and "Go back". The page says a void cannot be undone and the entry must be recorded again.
- **Remove** on a receipt opens a reason field, then the confirmation. The removed file is listed in the history.
- In a locked month the locked panel shows and Edit, Void, Remove and the picker are disabled. A salary whose salary month or paid month is locked shows the panel naming the locked month.
- A loan's "Loan received" entry has no Edit or Void here; its page says "Change this on the loan" with a link to it.
- History lists every version and every receipt change, newest first, with who, when, what changed and the reason.

#### R2.5 Salaries (`/records/salaries`), `Salaries.dc.html`
- **Record salaries paid:** salary month, date paid, method, then one row per person on that month's sheet (from the month they start to the month they leave, PRD §R5.3): tick, name and role, usual pay, amount paid (filled with the usual pay), note. Every tick starts empty (§4) and "Save N salary entries" is disabled with "Tick who was paid" until someone is ticked. Someone already paid for that month shows "Already paid ₦X on {date}" under their name; ticking them opens the confirmation "{Name} already has a salary for {month} (₦X on {date}). Record another?" with "Yes, record another" and "No, untick". The total and the count follow the ticks. "Save N salary entries".
- **Pay list:** person, role, started, usual pay, status, Edit; **+ Add a person**. The staff form has name, role, usual monthly pay, started (month), left (month, empty if still working), and, only when the pay is changed, "Why change the pay?". Someone who left stays listed as "Left" with the month.

#### R2.6 Loans (`/records/loans`), `Loans.dc.html`
- All loans with received, repaid, interest paid, still owed and status, and the total still owed.
- **+ Record a loan:** lender (pick or type; staff payees are left out of the picker), date received, amount borrowed (hint: "If the lender kept a fee, type the full amount borrowed and record the fee as an expense, Bank charges, the same day."), method, interest and terms, agreement files.
- One loan: its terms and files, four tiles (Received, Principal repaid, Interest paid, Still owed in the waiting style), and its repayments with the running "still owed after". Its four tiles are Received, Principal repaid (so it is not read as the Paid off status), Interest paid and Still owed. Every loan that is not voided is offered in the repayment picker; on a paid-off loan only an interest-only repayment can be saved. A loan dated in a locked month shows the locked panel with Edit loan and Void loan disabled; "+ Record a repayment" stays available, because a repayment counts in its own month ("Repayments dated in an open month can still be recorded."). The loan page has the same file list, picker, "File missing" and Remove (with a reason and the locked-month rule) as an entry. The loans list has **Download CSV**. **Edit loan** (lender picked or typed new, shown disabled with "This loan has repayments, so its lender can't change. Void its repayments first." while it has repayments not voided; date, amount, method, terms; with a reason; the amount cannot go below the principal repaid; no date after today), **Void loan** (reason, then confirmation; refused with "This loan has repayments, so it can't be voided. Void its repayments first, then the loan." while it has repayments that are not voided) and **+ Record a repayment** (the entry form with the loan chosen).
- A voided loan shows the Voided badge, ₦0.00 still owed, and "+ Record a repayment" disabled with "This loan was voided. Pick another loan or record it as an expense." beside it.

#### R2.7 Reports (`/records/reports`), `Reports.dc.html`
- **Year at a glance:** each month's income, spending, profit or loss, the year so far, and the month's status; months before records start say so in one row.
- **Spending by category:** a date range (native dates, starting on the last full month), then every category highest first (no collapsed "more" row) with a bar, the amount and its share of total expenses to one decimal place (41.3%). Bars are `--charis-brown` on `--border-soft`, decorative (`aria-hidden`), with the figure always beside them.
- **Machinery bought:** each machinery entry in the year, with the total.
- Each has **Download CSV**. On phones, the year shows one card per month.

#### R2.8 Months (`/records/months`), `Months.dc.html`
- One row per month, newest first (never two months in one row): name, status badge, who and when, the button (**Lock**, **Reopen**, or **Lock again**), and the month's full list of lock and reopen events, each with date, who and, for a reopen, the reason. A month reopened before shows "Reopened N times: show all", which opens the list (PRD AC-55.1).
- **Download CSV** of the Months list (every month, status, who and when, every reopen). After each lock or reopen, the success panel says "Saved. November 2026 is locked. Download the Months CSV and keep it with your records." (or "is reopened") That copy, kept outside the system, is what a restore from backup uses to lock the right months again.
- Lock: the in-place confirmation. Reopen: a reason, then the in-place confirmation.
- A month that has been locked, whether locked now or reopened, shows the waiting panel when its sales or payouts changed since the last lock, with the amount and a link; locking it again clears it.

#### R2.9 On a phone, `PhoneRecord.dc.html`, `PhoneLists.dc.html` and `PhoneMore.dc.html`
- The section links become a select above the page.
- The entry form is one column with full-width buttons; the receipt control offers the camera, photos or files.
- The monthly report (profit and cash), entries, loans and the year view show as cards, each card a link to what is behind it (`PhoneLists`).
- The salary sheet, one entry, one loan, months, categories and payees, and the category bars are drawn at phone width in `PhoneMore`.

#### R2.10 Categories and payees (`/records/settings`), `Categories.dc.html`
- Two tabs: **Categories** and **Payees**.
- **Categories:** add a category to a group (a name already in that group is refused beside the field); each group lists its categories with their number of entries, an On or Switched off badge, **Rename** and **Switch off** (or **Switch on**). System categories (each group's **Other**, and People › **Salaries and wages**) can be renamed but say "Always on". Loan interest is not a category. Nothing is deleted.
- **Payees:** staff payees are listed read-only with "Managed on Salaries" (no Rename, Change kind or Switch off). Add a payee (name and kind: supplier, lender or other, starting on Supplier; a name already used is refused); each payee shows its kind, number of entries, and this year's money out to it and money in from it (two figures), with **Rename**, **Change kind** (Supplier, Lender, Other) and **Switch off**. Staff are added on Salaries, and a payee can also be added while recording an entry.
- Every change is kept with who, when, before and after, and each category and payee row has a **History** link listing them. The loan page and each pay-list row have the same History list.

#### R2.11 Sales and payouts behind a figure (`/records/sales`, `/records/payouts`)
- Opened from a sales or payouts figure on the monthly report. Sales: each Phase 1 credit and refund (distributor orders) or Phase 3 payment and refund (supermarket orders) in the month, with date, order or account, amount, a refund shown as minus, and a link to the order. Payouts: each payout, with distributor, date and amount, and each payout voided as "got this money" marked so, with its counted lines.
- A Counted total that equals the figure, **Download CSV**, and phone cards.
- The "changed since locked" panel gives only the amount and links here; the reason for a change is on the order or payout itself.
- The payouts list has a help line: "Some money isn't counted here. A payout voided as 'did not get this money' that went to someone else, or a share settled outside the site that you paid: record it as an expense (Running the business, Other). Money you get back, or an adjustment a distributor paid back outside the site: record it as other income (Other)."

### R3. Words

| Place | Words |
|---|---|
| Refused, locked month | "{Month} is locked. Reopen it on Months to change this entry or its receipts." |
| Refused, future date | "The date can't be after today." |
| Refused, repayment too large | "This would take the loan below ₦0.00. Still owed: ₦X." |
| Refused, loan amount below repaid | "The amount can't be less than ₦X already repaid." |
| Refused, repayment on a voided loan | "This loan was voided. Pick another loan or record it as an expense." |
| Refused, loan dated after today | "The date can't be after today." |
| Refused, salary in a locked month | "{Month} is locked. Reopen it on Months to record this salary." (whichever of the two months is locked) |
| Refused, nothing ticked | "Tick who was paid." |
| Refused, empty or zero amount | "Type the amount, above ₦0.00." |
| Possible duplicate entry | "This looks like a payment already recorded:" then the match, and the tick "This is a different payment" |
| Typed payee switched off | "{name} is switched off. Switch it on in Categories and payees, or pick another." |
| Refused, interest above the repayment | "The interest part can't be more than the amount paid." |
| Refused, interest part blank | "Type the interest part. Type 0.00 if there is none." |
| Unanswered request found when a form opens | "We didn't hear back about this one. Send it again to check." |
| Refused, report dates | "The 'From' date must be on or before the 'To' date." |
| Refused, text too long (the field also has a matching `maxlength`) | "Keep it to {N} characters." beside the field: reference 60; note, reason and a salary line's note 500; loan terms 1000; payee, lender and staff name 120; category name and role 80 |
| Refused, a fourth file | "Up to 3 files. Remove one to add another." |
| Changing to a switched-off category | "{category} is switched off. Pick another, or switch it on in Categories and payees." (Edit keeps the entry's own category in the select, and the entry's own payee in its field, each marked "switched off", and saves other changes with it.) |
| New record dated in a locked month | "{Month} is locked. Reopen it on Months to record anything dated in it." |
| Refused, repayment before the loan | "The repayment can't be dated before the loan was received ({date})." |
| Refused, voided record | "Voided. Record it again to change it or add a receipt." |
| Refused, duplicate category or payee | "\"{name}\" is already there." |
| Refused, file too big | "{file} couldn't be added. Use a file up to 10 MB." |
| Refused, wrong type (HEIC and others) | "{file} couldn't be added. Use PDF, JPG or PNG. On an iPhone, take a screenshot of the receipt and choose that." |
| Refused, loan with repayments not voided | "This loan has repayments, so it can't be voided. Void its repayments first, then the loan." |
| Second salary | "{Name} already has a salary for {month} (₦X on {date}). Record another?" with "Yes, record another" and "No, untick" |
| Other with no note | "Say what this was. \"Other\" always needs a note." |
| Empty reason | "Say why. A reason is needed." |
| Stale save | "Changed by {name} at {time}. Reload to see it." |
| Receipt upload failed | "Receipt not saved. Add it again." |
| Receipt object missing | "File missing" |
| Profit or loss of ₦0.00 | "Broke even: ₦0.00" (and "In equals out: ₦0.00" for net cash) |
| Refused, loan date after its first repayment | "The loan date can't be after its first repayment ({date})." |
| Refused, staff dates would drop a paid month | "{Name} has a salary for {month}. Keep that month inside their dates." |
| Refused, locking a future month | "Only this month or an earlier one can be locked." |
| Refused, staff name already a payee | "{Name} is already a payee. Rename that payee first, or pick a different name." |
| Refused, missing method | "Pick how it was paid." |
| Refused, missing date | "Pick a date." |
| Refused, missing category | "Pick a category." |
| Refused, left before started | "The left month can't be before the started month." |
| Refused, switched-off payee | "{name} is switched off. Switch it on in Categories and payees, or pick another." |
| Refused, empty name | "Type a name." |
| Refused, lender change with repayments not voided | "This loan has repayments, so its lender can't change. Void its repayments first." |
| Refused, person not on that month's sheet | "{Name} isn't on the pay list for {month}. Check their started and left months." |
| Counts in buttons and messages | "1 salary entry", "2 salary entries"; "Saved: 1 salary", "Saved: 2 salaries" |
| Refused, salary month after this month | "Pick this month or an earlier one." |
| Empty month | "Nothing recorded for {month} yet." |
| Empty list (a filter matches nothing) | "Nothing matches these filters." |
| Request key used by another window | "This was already sent from another window. Reload to see it." |
| Refused, staff member as lender | "{name} is staff (managed on Salaries), so they can't be a lender. Pick or type another lender." |
| Report error | "The report couldn't load. Try again." (never ₦0.00) |

---

## Part B: Blog

Covers the website's blog (`/blog`, posts, author pages, share tags, sitemap and RSS) and the staff admin's Blog section. Built as Phase 6. Its sections are numbered §B1, §B2 and so on; a § number with no letter is a core section of this document.

**Status:** Draft v3, 6 December 2026 (v3: review round 2 of PR #66: same-person stale words, the no-profile Author list, the copy fallback. v2: review round 1 of PR #66: Delete draft, Open the post and Copy the address, one-live-post state, new refusal words), from the Phase 6 investigation canvas after the first five-reviewer review (S12, S15, S16 and the canvas notes fixed).

---

### B1. Look, colour and movement

- **Built from the website's own components** (owner, 6 December 2026, as §F2.1a): the page tops as About Us (title left, ringed photo right), the cream `About` band for the post page's closing band, `Card` (40px radius, `--shadow-card`, 1px white border) for post cards, the `about__button` pill (brown, yellow circle) for main actions, the header and footer unchanged. Nothing is drawn across the whole screen; content stops at 1440px; side margins 100px on desktop, 48px under 1025px, 20px under 650px.
- **Spacing as the Phase 4 pages:** 220px between sections on desktop and 140px on phones, 200px from the page top to the first section (140px on phones), 180px before the footer (140px on phones).
- **Colour:** every readable small text (dates, read time, roles, card summaries, labels above headings, hints) is `--text-body` `#696666`. `#9A9A9A` and the website's `#CAC3AB` label colour are never used for text (§2; the Phase 4 team's choice for labels). Topic tags are `--charis-brown` text on `--charis-cream`. Never white on yellow.
- **Shapes (§3):** standard and admin buttons 15px (`--radius-md`); pills `--radius-pill`; form fields 15px; cards and panels 40px (20px on phones); picture corners inside cards follow the card; tag pills `--radius-pill`.
- **Movement** (owner rule: pictures, buttons and design-like pieces only, never headings or text; card text never fades). AOS defaults as About Us (100px travel, 800ms, ease, `once: false`), turned off with reduced motion (ARCHITECTURE §B6.3):

  | Animates | Effect |
  |---|---|
  | Each card's cover picture (only the picture, inside the card) | `fade-up`, 100ms apart along a row |
  | Load more posts pill | `fade-up` |
  | Post page: the cover picture | `fade-up` |
  | Author box photo and author page photo (yellow-ringed circle) | `zoom-in` |
  | Closing band: its picture `fade-left`, its two pills `fade-up` | |

  **Never animated:** headings, the label above them, summaries, card text, tags, dates, author lines, the post's words, lists and quotes, pictures inside the post (the reading column stays still), share links, the header, footer and the Ask Charis button.
- **Ask Charis** (§F3.1): on every blog page. These carry `data-bottom-cta`, so the button moves up clear of them at 375px: Load more posts, Try again, the empty home's See our products, and the closing band's See our products and Where To Buy.

### B2. Website pages

#### B2.1 Blog home (`/blog`), `BlogHome.dc.html` and `BlogHomePhone.dc.html`

- **Owner decision (owner, 7 December 2026, looking at `/blog`: "we dont need all this" … "we just need the all posts the page is too noisy"):** the home is the page heading and the list of all posts only. The lead line, the See our products pill at the top, the topic buttons, the featured post band and the "Latest from Charis" title are removed; `BlogHome.dc.html`, `BlogHomePhone.dc.html` and the home rows of `States.dc.html` are superseded on these points (not redrawn). Topics stay on posts as the card tag.
- **Top** (About Us page top): label "Stories, recipes and news" (18px 700 `#696666`) and title "The Charis Blog" (64px Nunito 900, 40px on phones). Photo on the right: a Charis kitchen photo in the yellow-ringed circle (the existing About Us photo until Charis supplies one).
- **The list**, 80px under the top: every live post as a card, newest first, so the newest post is the first card. It carries a heading "All posts" for screen readers only (not shown), keeping headings in order.
- **Cards:** `Card` look, 360px wide on desktop in a wrapping row, full width (up to 400px, centred) on phones. Inside: the whole cover (owner, 10 December 2026: product photos are shown whole, never cropped; 16:9 frame, `object-fit: contain`, cream background, top corners follow the card), the tag, the title (24px 600), the summary (16px `#696666`, at most 3 lines), and the author line (36px photo or letter circle, name 15px 700, date and read time 14px `#696666`). The whole card is one link.
- **Load more posts** pill, centred, 80px under the cards; gone when there are no more.

#### B2.2 Post page (`/blog/{slug}`), `Post.dc.html` and `PostPhone.dc.html`

- Reading column 720px wide, centred (20px sides on phones).
- "All posts" link, tag, title (52px 700; 34px on phones), summary (20px `--text-body`), author line (56px photo, name as a link to the author page, then "{role} · {date} · {n} min read" in 14px `#696666`).
- Cover (whole, never cropped: owner, 10 December 2026): full content width on desktop (40px radius, at most 520px tall, `object-fit: contain`, cream background), the column width on phones (20px radius).
- **The post's text:** 19px (18px on phones), line height 1.75, `#2D2D2D`. Heading 30px 700 (26px on phones), 56px above; small heading 22px 700; paragraphs 22px apart; lists with 26px indent; quote with a 6px `--charis-yellow` bar on the left, 24px italic `--text-strong`; links `--charis-brown` 700 underlined; pictures full column width, 20px radius, with their description as the picture's `alt` and, when the description is under 120 characters, also shown under it in 15px `#696666`.
- **Share this post:** WhatsApp, Facebook, X, Copy link: 44px links, 15px radius, 1px `#696666` border, each with a 26px yellow circle holding a brown icon. Copy link shows "Link copied." in `--success` for 3 seconds, announced to screen readers.
- **Author box:** 1px `--border`, 40px radius (20px on phones), 100px photo (72px on phones), "Written by" label, name 24px 700, role, bio, "More posts by {first name}" link.
- **More from Charis** (label "Keep reading"): up to three cards; the section is left out when there are none.
- **Closing band** (cream About band): label "Made in Port Harcourt", heading "Try Charis at home", one line, the See our products and Where To Buy pills, and a product photo. For Distributors and supermarkets posts, use Work with Charis, with For distributors and For supermarkets pills.

#### B2.3 Author page (`/blog/author/{slug}`), `Author.dc.html`

- About Us top: role as the label, name as the title, bio, "{n} posts" ("1 post") in 18px 700, photo in a 300px yellow-ringed circle (200px on phones, above the text), or a cream circle with the first letter in brown when there is no photo.
- "Posts by {first name}" then cards as §B2.1, 12 then Load more posts.

#### B2.4 Footer, `Footer.dc.html`

- **Switch off** (today until the first posts are live): the website footer's Company column is About Us, Where To Buy, Distributors, Supermarkets, Become a distributor (and Distributor sign in from launch step 9), Contact Us: no Blog. The portal's is unchanged.
- **Switch on:** Blog after About Us, to `/blog` on the website (same tab) and to `https://foodsfromcharis.com/blog` on the portal. Nothing else moves.

#### B2.5 States, `States.dc.html`

| State | Where | Look and words |
|---|---|---|
| Loading | home, author page | grey rounded shapes where three cards go (`#F0F0F0`, no shimmer), announced "Loading posts" |
| Loading | post page | the "All posts" link and a grey block for the title and cover |
| No posts at all | home | "No posts yet. Come back soon." with the See our products pill |
| One live post | home | one card and no Load more (owner, 7 December 2026: no featured post and no topic filter, so no empty-topic state) |
| Can't load | home, post, author | "We can't load the blog right now." with a Try again pill (`data-bottom-cta`) |
| Load more failing | home, author page | the cards stay; under them "We can't load more posts right now." with Try again |
| Not live or unknown | post, author | the website's "Page not found" page |

### B3. Staff admin: Blog

#### B3.1 Look

As §8 and the Phase 5 screens: the yellow strip "CHARIS STAFF AREA: distributors can't see this", then "Signed in as {name}" and Sign out; the brown bar with the logo on a white tile, the "Staff admin" badge and the links (Orders after Queues: owner, 10 December 2026) Queues, Orders, Applications, Distributors, Outlets, Website answers, **Blog**, Supermarkets, Business records, Notifications, Settings; the `--surface-alt` page; white panels (1px `--border`, radius 20px (`--radius-lg`), 24px padding, no shadow); page titles 34px 900; tables with 13px 700 `#696666` headings; 44px controls; standard buttons with 15px radius.

Status badges use main DESIGN status styles, text plus colour: **Live** (success: `--success` background, white text), **Draft** (waiting: `--surface-alt` with a 1px border, `--text-strong`), **Taken down** (neutral: `--charis-cream` with a 1px `--charis-brown` border, brown text).

#### B3.2 Blog posts (`/blog`), `AdminPosts.dc.html`

Title "Blog posts", the line "Posts on foodsfromcharis.com/blog. Changes show on the website within about 10 minutes.", My blog profile (link) and New post (button). Filters panel: Show (All, Drafts, Live, Taken down), Topic, search "Search titles and summaries". Table: cover (72 by 48, 10px radius), title (link) with the status line under it ("Live again since {date}" for a post published again after a take down), status badge, topic, author, last change. "{n} posts." under the table. Empty: "Nothing here yet." with New post. Under 650px each row is a card.

#### B3.3 Writing template (`/blog/new`, `/blog/{id}`), `AdminPostEdit.dc.html`

- Main panel, in order: Title (22px 700 field, "32 / 90" count), Cover picture (picker, preview, Change picture), Describe the cover picture, Short summary ("83 / 200"), Author and Topic side by side (one column on phones), then Post.
- **Topic reminder** (shown only with Distributors and supermarkets): a neutral panel under the Topic field with the PRD §B5 words and links to `/distributors`, `/supermarkets` and the terms page.
- **Recipe starter:** when Post is empty, Start a recipe inserts sections for the introduction, ingredients, method and serving. The writer replaces the prompt text. The number help explains that cooking temperatures such as 180 degrees are allowed, price or earnings amounts of 100 or more are refused, and dates with eight numeric digits are refused; use a month name.
- **Post:** Write / Preview tabs (44px, 15px radius), the toolbar (44px square buttons with visible names for screen readers: Heading, Small heading, Bold, Italic, List, Numbered list, Quote, Link, Picture), then the text box (monospace 15px, line height 1.8, at least 520px tall, "1,240 / 20,000"). Help under it: "Use the buttons, or type the marks yourself. Preview shows the post as readers will see it. Links start with https:// or are a page on our website, such as /where. Up to 10 pictures. Prices, phone numbers, emails and @handles can't be saved."
- **Side panel** (under the form on phones): Status (badge, characters, words, read time, address with its fixed or "follows the title until published" note), the buttons (Draft: Save draft, Preview, Publish, then Delete draft in the destructive style; Live: Save changes, Open the post, Copy the address, Take down; Taken down: Save changes, Publish again, View history), the "still missing" line under Publish ("To publish, add: cover picture, summary."), then "What readers will see": the share card preview and the blog card preview, then History.
- **Phones:** the buttons stick to the bottom of the screen in a white bar with a top border (as Outlets).
- **Errors:** each beside its field in 14px 700 `--error` with the field's 2px `--error` border, and "Not saved. Check the fields marked below." at the top. Typed text stays.

#### B3.4 Confirms, live and taken down, `AdminPublish.dc.html`

The two-step confirmation (§9 row 17), with the PRD FR-67 words: Publish, Update the live post, Take down (destructive style), Delete draft (destructive style). After each: "Published. It will be on the blog within about 10 minutes.", "Saved. Readers will see it within about 10 minutes.", "Taken down. It will be gone from the blog within about 10 minutes.", "Draft deleted." A stale save shows the PRD words in the error panel at the top, keeping the form.

**Checking the share card** (live posts): under Open the post and Copy the address, the line "Once the post shows on the blog (up to about 10 minutes), paste the address into WhatsApp to yourself. The card should show the title and picture." Copy the address says "Address copied.", or, when the browser refuses, "Copy this address: {address}" with the address selected

#### B3.5 History (`/blog/{id}/history`)

A list, newest first: what happened, who, when (Lagos time); each edit opens to show the before and after of each changed field, the before in a `--surface-alt` box and the after in a white box, labelled "Before" and "After" (never colour alone).

#### B3.6 My blog profile (`/blog/profile`), `AdminProfile.dc.html`

Name readers see, Role, Photo (round 96px preview, Change photo, Remove photo), Short bio ("118 / 300"), Save profile. The help line under Name: "Your name, role, photo and bio show on your posts and your author page, and stay on your posts if you leave Charis." Beside it, "What readers will see": the author box preview.

#### B3.7 Phone, `AdminPhone.dc.html`

At 375px: the list as cards (cover, title, status badge, topic, author, last change), the writing template in one column with the sticky bar, and the side panel under the form.

#### B3.8 Words for refusals

| Detail | Words beside the field |
|---|---|
| `too_short`, `too_long` | "Use {min} to {max} characters." (or "Use up to {max} characters.") |
| required at publish | "Add this before publishing." |
| `required` on the title, on any save | "Add a title to save." |
| `no_prices` | "Don't put prices on the website." |
| `no_long_numbers` | "Don't put phone or bank numbers here, and write dates with the month as a word." |
| `no_contact` | "Don't put email addresses or @handles in posts. People can reach Charis from the Contact page." |
| `bad_link` | "Links must start with https:// or be a page on our website, such as /where." |
| `contact_link` | "Don't link to WhatsApp chats, since they carry a phone number. Link to the Contact page instead." |
| `bad_picture` | "Add pictures with the Picture button." |
| `too_many_pictures` | "A post can have up to 10 pictures." |
| `missing_picture` | "A picture in this post didn't finish uploading. Add it again." |
| `not_allowed` (author) | "Choose a current staff member." |
| `invalid_status` | "This post has changed status. Reload to see it." |
| network failure | "Not saved. Check the connection and try again. Your text is still here." |
| a refused Publish (fields at the top) | "Not published. Check the fields marked below." ("Not saved. Check the fields marked below." is for saves only) |
| Save changes with nothing changed | "No changes to save." |
| `gone` | "This post is already deleted." (then back to the list) |
| `not_found` (an action on a post that was never saved) | "This post was not saved. Your text is still here. Save it again." (the screen saves a new post before it publishes it, so this is rare) |
| stale, by someone else | "{name} changed this post at {time}. Your changes are still here: copy anything you need, then reload." |
| stale, by the same person | "You saved this post at {time} from another screen. Your changes are still here: copy anything you need, then reload." |
| no blog profile (Author field) | the list of colleagues as usual, and beside it "Save your blog profile first." with a link to My blog profile; a colleague can be chosen and the post published; typed text stays |

### B4. Accessibility checklist for this phase

- One `h1` per page (the page or post title); headings in order; the post's `##` is `h2` and `###` is `h3`.
- Every picture has its description as `alt`; a decorative grey loading shape is hidden from screen readers.
- Topic buttons are links with `aria-current`; Load more posts is a button that moves focus to the first new card.
- Share links name their target ("Share on WhatsApp"); Copy link's result is announced.
- The toolbar is a `role="toolbar"` with named buttons and arrow-key movement; Write and Preview are tabs.
- 44px targets, visible focus (§8), no side scroll at 375px, AA contrast for every text listed in §B1.

### B5. New styles (Pending the owner's approval)

Added to §9 as one Pending row: topic buttons and tag pills; the reading column sizes and the quote's yellow bar; share links with yellow icon circles; the author box; the grey loading shapes; the admin Live, Draft and Taken down badges as mapped in §B3.1; the Before and After boxes in History; the Distributors and supermarkets reminder panel.

### B6. Mockups

`docs/mockups/blog/` (README there). Where they differ from this file, this file and `docs/DESIGN.md` win on colour, size and state; the mockups win on layout, except the blog home, where §B2.1's owner decision of 7 December 2026 (no lead line, top See our products pill, topic buttons or featured post) wins over `BlogHome.dc.html`, `BlogHomePhone.dc.html` and `States.dc.html`.

---

## Part H: Help in the admin and the portal

Covers the Ask Charis button and box on every signed-in admin and portal page, and the admin's Help answers section. Requirements: PRD Part H. Build: ARCHITECTURE Part H. Mockups: `docs/mockups/help/`.

**Status:** Draft v1, 13 December 2026, for the owner's review.

### H1. Look (owner, 13 December 2026: "the same type on the website")

The Help box is the website's Ask Charis box (§F3), the same in the admin and the portal: the same pill button, panel, header, bubbles, pills, typing area, phone full screen, states, behaviour and motion, with the same sizes and colours, and the same name, **Ask Charis** (owner, 13 December 2026, showing the website button: "like this"). Only the words, the tabs (§H3), the link pill and the states in §H4 differ. It uses the shared CSS variables (§7), which hold the website's values, so no new colour, size or radius is added. The panel's 150ms fade and rise is left out when reduced motion is preferred.

### H2. The button

- The Ask Charis button exactly (§F3.1): the brown pill with the 48px `--charis-yellow` circle and brown speech-bubble icon, white Nunito 700 16px words, fixed bottom right 28px from the edges with the site's soft shadow, icon only on phones (under 650px) 16px from the edges above `env(safe-area-inset-bottom)`. The words are "Ask Charis", as on the website.
- Accessible name "Ask Charis, open questions"; with an unseen reply, "Ask Charis, 1 new reply" (or "{n} new replies") and a 12px `--error` dot with a 2px white ring at the circle's top right.
- It never covers a page's main button on a phone: the same `data-bottom-cta` rule as §F3.1, on the portal's checkout, pay and upload buttons and the admin's review, record payment and save buttons.

### H3. The box

- **Header:** as §F3.2, "Ask Charis" for the title, close button "Close Ask Charis". Under the header, two tabs as the admin's existing tab style: **Ask** and **Your questions** (with the new-reply dot when unseen).
- **Ask tab:** as §F3.2 and §F3.4, with these words:
  - Greeting: "Hi, ask how to do something or what something means."
  - Heading over the suggestions: "Common questions".
  - Placeholder: admin "e.g. How do I make a shop a branch?", portal "e.g. How do I pay for an order?".
  - Small line: "Answers are written by the Charis team. Ask Charis is not a person. Questions you send are read by Charis staff and kept for up to 180 days after the reply. Don't type passwords or bank details."
  - An answer's link shows as one brown pill with the yellow arrow circle, "Open {page}". It goes to that page in the same tab and closes the box (the conversation is kept). A pending distributor sees no link to approved-only pages (PRD §H4).
  - The text field has `maxlength="300"`.
- **Your questions tab:** a list, newest first. Each item is a white card (1px `--border`, 20px radius, 16px padding): the question in 16px `--text-strong`, the date asked in 13px `--text-body`, and a status badge in the main status styles (text plus colour): **Waiting for a reply** (waiting), **Answered** (success), **Closed** (neutral). An answered item shows the reply in a `--charis-cream` bubble under it, with "{name or Charis team}, {date}" in 13px. An unseen reply has a 4px `--charis-yellow` left bar until the tab has been open once. Empty state: "You haven't sent any questions."

### H4. States (in addition to §F3.4)

| State | What shows |
|---|---|
| Did you mean | "Did you mean:", up to 3 question pills, and **Send to the Charis team** |
| No match | "Nobody has written an answer for that yet." with **Send to the Charis team** and **See common questions** |
| Sending | **Send to the Charis team** shows "Sending…" and is disabled |
| Sent | "Sent. The Charis team will reply here." with **See your questions** |
| Numbers or email | "Take out numbers and email addresses, then send it again. Don't send bank details here." (the question stays in the field) |
| Too many waiting | "You have 5 questions waiting. The team will reply soon." with **See your questions**; the text stays in the field |
| Can't send | "Couldn't send your question. Try again." with **Try again**, which resends the same question; the text stays in the field |
| Too short | "Type a little more, at least 3 letters." (1 or 2 characters; nothing is sent) |
| Empty Send | As §F3.4: "Type a question first." under the field |
| Signed out elsewhere | "Sign in again to use Ask Charis." with **Sign in** |
| Answer switched off | An answer shown earlier in the conversation that staff have switched off is replaced by "That answer isn't available any more." |
| Can't load | "Help isn't available right now." with **Try again** |

There is no price state, shop state or product list.

### H5. Staff admin: Help answers

The staff Ask Charis box shows answers kept here, in Help answers; the website's Ask Charis answers stay in Website answers. The Help answers page says so under its title: "Answers staff and distributors see in Ask Charis inside the admin and portal. Answers for website visitors are in Website answers."

Admin layout as every section (§8). New menu item **Help answers** after Website answers. Two tabs at the top: **Answers** and **Questions for the team ({n} waiting)**.

#### H5.1 Answers (`/help-answers`)

As §F4.1, with Audience (All, Staff, Distributors) in place of Topic. Table: Main question, Audience (plain text "Staff" or "Distributors"), Suggested, Status (On / Off), Last changed. **Add answer** brown button.

#### H5.2 Add or edit (`/help-answers/new`, `/help-answers/:id`)

As §F4.2 with: Audience (two radio buttons, Staff or Distributors, required, first); Answer up to 1,000 characters with a counter; **Link** (a select of the pages for the chosen audience, ARCHITECTURE §H6.2, first option "No link"; changing the audience clears it); no Topic and no Buttons. The preview shows the answer as it looks in that app's Help box. Errors beside the field, in the words of PRD §H5.

#### H5.3 Questions for the team (`/help-answers/questions`)

- A list of cards, waiting first, oldest first, then answered and closed. Each card: the question (16px `--text-strong`), "{asker} · Admin" or "{business name} ({reference}) · Portal" with the business name linking to the distributor, the date, and its status badge.
- A waiting card has a **Reply** field (label "Reply to {first name or business name}", help text "They see this in Ask Charis. Distributors also get an email saying you replied."), a tick **Also save as a Help answer**, **Send reply** (brown button) and **Close without a reply** (a plain link button, with a Confirm: "Close this question without a reply? They will see it as closed.").
- An answered card shows the reply and who sent it, with **Change reply** (opens the field again with the reply filled in).
- A closed card shows "Closed without a reply" and keeps a **Reply** field, so a mistaken close is undone by replying.
- After Send reply with the tick, the add-answer form opens filled in and set to Off, with the notice "Take out anything that names this person or business before switching it on."; leaving it unsaved keeps the reply sent.
- Phone: one column, buttons full width.

#### H5.4 Admin home tile

"Questions for the team" in the queue tile style (§8), the waiting count, and the age of the oldest ("oldest 2 days"); over 24 hours the age is `--error` and says "over 24 hours" (DASH-07). Shown only when the count is more than 0. PRD FR-73 and ARCHITECTURE §H5 match this.

### H6. Accessibility checklist

As §F5 for the box and §8 for the admin screens: keyboard alone, focus returns to the Ask Charis button, `aria-live="polite"` on new messages, the tabs as a real tablist, 44px targets, no side scroll at 375px, the dot never the only sign of a new reply (the accessible name and the tab text say it too).

### H7. Mockups

`docs/mockups/help/`: `AdminHelpBox` (admin page with the box open, a matched answer and its link), `PortalHelpPhone` (portal at 375px, no match and Send to the Charis team), `YourQuestions` (the tab with waiting, answered and closed items), `AdminHelpAnswers` (the list), `AdminHelpAnswerEdit` (the form with preview), `AdminHelpQuestions` (questions for the team with a reply open). Where they differ from this part, this part wins.

## Part P: Customer prices

Design canvas: "Phase 8: customer prices" (https://claude.ai/artifact/TKkNBS1M85Se372rNynvAH); copies of its screens are in `docs/mockups/prices/`. Requirements: PRD Part P. Uses only the core tokens and components (§1 to §4) and the live admin's layout: the yellow staff strip, the brown bar with the menu across the top, chip tabs, white panels with a 1px `--border`, and one dark main Save per screen. Where the mockups and this part differ, this part wins.

### P1. Words on screen

- Staff see **Base price**, **Own price** and, for a shop, **Head office price**. A row is named "{product}, {size}" ("Premium Date Fruit Syrup, 1 litre bottle"), with its pack under it ("Carton of 12 bottles"). The word "variant" is not used.
- Money is NGN in the core format; money columns are right-aligned with tabular figures.
- Distributors never see any of these words (PRD AC-81.1).

### P2. Products

- **Menu:** Products sits between Distributors and Outlets in the top menu. Settings loses Products and Prices.
- **Tabs (chips):** **Products** and **Price history**. Top right: **+ Add a product** (main button).
- **List:** a table with Product (a link), Sizes and Customers with own prices (right-aligned numbers, "None" for zero) and Status: "On sale" and "On sale: {n} of {m} sizes" (success), "Own prices only" (waiting), "Not on sale: {what is missing}" (error), each text plus colour.
- **A product's page:**
  - **About the product:** photo, Name, Group (hint "For example \"Cereal\"."), Description, **Change photo** (secondary).
  - **Sizes and base prices:** one bordered block per size, its fields on a four-column grid so they line up from row to row:
    - **Size:** Amount (hint "As on the label."), Measure, Container, and **Size shows as** with the name written for staff ("Written for you, and used as the size's name everywhere.").
    - **Pack:** Sold as (hint "What one order item is."), How many inside, Smallest order (hint "1 means any amount."), and **Pack shows as** ("Written for you from the size's container. Pick Unit and the number goes away.").
    - **Prices:** Wholesale price (hint "What distributors pay for their own orders."), Middleman price (hint "Used for distributors' supermarket earnings."), Supermarket price (hint "What supermarkets pay."), and the **On sale** tick.
    - The size's status pill and "Last changed {date} by {name}" sit at the top. A size not on sale has a dashed `--charis-yellow` border, and each missing field says "Needed before it can go on sale." in the error style.
    - **+ Add a size** (secondary) under the blocks.
  - **Customers with their own price:** "For this product only. Everyone else pays the base price.", **+ Add a customer's price** (secondary), and a table: customer with a Distributor, Supermarket or "Shop of {head office}" pill, size, kind, their price (bold, right) and base or head office price (muted, right), and **Change** (labelled with the customer).
  - **One Save:** a full-width bar at the bottom with **Save product** (main) and "Saves the product and every size, with its prices and On sale, together. A changed saved price asks for a reason first."
- **Phone:** one column; each grid becomes a stack; Save product full width.

### P3. A customer's Prices tab

On a distributor's page and a supermarket's page, a **Prices** chip tab after the existing tabs (a supermarket's: Shops, Statement, Orders, Prices).

- **Top line** (muted): for a distributor, "What {business} pays. Leave Use base price to follow the base price list."; for a head office, "These prices apply to both shops billed to {name}, except where a shop has its own. {n} shop has its own price for {m} size: see it under Shops."
- **Filter chips:** **All sizes** and **Own prices only ({n})**, counting sizes.
- **Table**, fixed column widths: Product (size and pack, and a "Base prices" or "Own price" pill), then for a distributor **Wholesale price** and **Middleman price**, each cell: the base price (muted), **Use base price**, and **Own price** with its ₦ box on the same line. The box is greyed out with "Base price" on Use base price, so every row is the same height and the boxes form a column.
- A size sold only through own prices shows "No base price: sold only to customers with their own price" and **Not sold to them** in place of Use base price.
- **Supermarket rows with a linked distributor** add "Linked distributor {name}: middleman price ₦{x}. Margin ₦{y} per {pack}." When the margin is not above zero, in the error style: "No margin: the price is ₦{x} below the middleman price, so {name} earns nothing on this size."
- **One Save:** a bar at the bottom with **Save prices** (main), "One Save for the whole tab. A changed saved price asks for a reason first." and **See price changes**.
- **Saved:** the success panel, "Saved. New orders for {customer} use these prices. Invoices already issued don't change." It goes after 8 seconds (core).
- **Errors** beside the field: "Enter a price above ₦0, in naira and kobo."
- **Phone (375px):** each row is a card: product and size, pack and base price, the choices stacked, the box full width; one Save prices at the end.

### P3a. A shop's own prices

Under **Shops** on a head office's page: the shops as cards ("Head office prices" or "Own price: {n} sizes"), and for the chosen shop a panel "{shop}: prices" with "This shop pays {head office}'s prices unless you give it its own price for a size. Its invoices still go to the head office." The table: Product, Head office price (with "Head office's own price" or "Base supermarket price" under it), This shop pays (**Head office price** or **Own price for this shop** with its box; the greyed box says "Head office price"), and Linked distributor (middleman price and margin). One **Save prices**.

### P4. Price step on approval and on a new supermarket

- **Approving a distributor:** the fieldset **Which prices does {business} pay?** with **Base prices** (chosen) and **Set their own prices now**. The second shows the §P3 table (stacked cells: base, Use base price, Own price with its box). The Approve button keeps its label and confirm.
- **A shop starting to buy from Charis**, with **It is a new supermarket and pays its own invoices**: the same fieldset with **Base supermarket prices** and **Set its own prices now**, saved by the outlet page's one Save. With **Add it as a branch**: "It pays {head office}'s prices. You can give this shop its own prices on its supermarket page."
- If a row is wrong, nothing is saved: "Check the prices marked below. Nothing was saved yet." and the field shows its error.

### P5. Saving changed prices, with one reason

- Pressing a screen's Save when any saved price changed or was removed opens, in place above the Save bar (the core's in-place confirmation, not a pop-up), a waiting-style panel: "Save {n} price changes for {customer}?", a table (Product, Kind, Now, New, What happens: "Change", "Back to base price", "New own price: no reason needed"), "New orders use these prices. Invoices already issued don't change.", **Reason for the {n} changes to saved prices** (hint "Kept in the price record with each change. Up to 300 characters."), **Yes, save these prices** (main) and **Cancel** (secondary), and "All the changes are saved together, or none are."
- Left empty, the Reason field turns red: "Give a reason for the change."
- Saves with only first prices save straight away.

### P6. Price history

**Products › Price history.** Filters: product, customer (search), kind (Wholesale, Middleman, Supermarket), from and to dates (date fields); **Download CSV**. Table, newest first: date and time (Africa/Lagos), staff member, product and size, whose price ("Base" or the customer), kind, old and new (right-aligned; "Base price" for a removed own price) and reason. No edit or delete controls anywhere. Phone: one card per change.

### P7. Portal

Nothing changes in the portal's look. Prices are the distributor's price used, with no extra words.

### P8. Supermarket order screen

Each line's price is the shop's price used; a line that used an own price shows the "Own price" pill (staff only). The margin line uses the linked distributor's middleman price used, with the §P3 warning.

### P9. Mockups

`docs/mockups/prices/`: `ProductsList`, `ProductPage`, `Main` (a distributor's Prices tab), `ApproveWithPrices`, `SupermarketPricesPhone`, `ShopPrices` (a shop's own prices), `PriceChange` (saving changed prices with one reason) and `PriceHistory`. All prices in them are examples.
