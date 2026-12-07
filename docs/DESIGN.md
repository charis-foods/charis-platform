# Charis Design Reference

The website values in sections 1 to 6 were verified from the source of the public website (`charis-foods/charis-website`, `src/**/*.css` and components) on 30 November 2026. **Everything the website does not have is an extension, and section 9 lists every one.** This is the DES-01 record required by the PRD (section 14.5). Both apps, the distributor portal and the staff admin, must use these values. Do not guess new ones; if something is missing, extend these rules and add it to section 9.

The website values were read at `charis-website` commit `8833272`. The screens follow `docs/mockups/` and `ARCHITECTURE.md` v16. **If they differ:** ARCHITECTURE wins on wording and behaviour, this file wins on colour, size and state, and the mockups win on layout. The mockups still draw some values this file replaces (for example `#E8F3E9`, 15px admin fields, gold upload border, underlined tabs, green or ticked reported amounts); do not copy those.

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
| Field label | 15px, 700 | 15px, 700 | same |
| Table cells | 15px | 15px | same |
| Help text, errors, small labels | 14px | 14px | same |
| Badges and table headings | 13px | 13px | same |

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
- **Spacing scale (extension):** from the mockups. Of these, the website itself uses 10, 20, 40 and 80px: 4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 56, 80px. Usual gaps are 6px label to field, 12px in a group, 18-20px between fields or cards and 28px between page sections. Portal pages have 48px above and 80px below; admin pages 28px and 64px.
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
- Below 1200px (`MENU_BREAKPOINT` in `apps/website/src/components/Header/menuBreakpoint.ts`; the seven items don't fit on one line from 1025px, so the breakpoint moved up as `docs/phase-4/DESIGN.md` §2.4 allows; only the menu rules moved, the logo rules stay at 649px) the links are hidden and a hamburger icon (`react-icons` BiMenu, 40px) opens a white menu with `--shadow-menu`, 200px wide: Home, then each group under its heading (Nunito 700 13px uppercase `--text-body`, 5.69:1 on white) with its links indented 12px, then Get in Touch. Every row is at least 44px tall.

### Home page sections on the public website (owner, 7 December 2026)
- Order: hero pictures, Our Products, About Us, Why people choose us, **Where To Buy**, **Work with Charis**, then the **Contact Us** block, then the footer. Every other page now has a section on the home page.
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

- At 649px and below the links move into a menu opened by a 44px or larger button with a label and `aria-expanded`. The menu is white with `--shadow-menu`. The menu shows the cart as "Cart (n)". Pending and approved distributors sign out with the button on Profile (`Profile.dc.html`), which shows even while Profile is loading or has failed to load, so there is always a way to sign out (AC-01.4).

### Footer
- Background `#F8F8F8`. On the website, five short columns (owner, 6 December 2026: more columns, fewer rows), 40px apart with 6% side padding; three columns from 650 to 1000px; on phones a two-column grid with the brand across the top:
  1. Logo (150px), "Charis Foods" (Nunito 700 32px), "Functional and wholesome foods." (400 16px)
  2. **Products:** Premium Date Fruit Syrup, Multi Grain Cereal, Multi Grain Whole Meal, Oats Cereal Mix, Dates Seed Tea
  3. **Company:** About Us, Blog, Contact Us
  4. **Work with us:** Where To Buy, Distributors, Supermarkets, Become a distributor, and Distributor sign in at launch (`docs/phase-4/ARCHITECTURE.md` §2)
  5. **Social:** Instagram, Facebook, Twitter as 40px yellow circles (12px apart on phones)
- The portal footer keeps its own **Discover** and **Company** columns (Company: About Us, Blog, Where To Buy, Become a distributor, Contact Us, with Phase 4's Distributors, Supermarkets and Distributor sign in); it is not changed by the website's five columns. Phase 6: Blog shows only when the blog switch is on (the website's is on since 7 December 2026, the portal's stays off until launch step 9), going to `/blog` on the website and to `https://foodsfromcharis.com/blog` after About Us on the portal (`docs/phase-6/DESIGN.md` §2.4). In the portal, each social circle sits inside a 44px link.
- Bottom line: copyright, Nunito 400 16px.
- The footer is content height on the site (owner, 6 December 2026: the full-screen footer and the "Designed by" credit were removed) and in the portal, because a full-screen footer gets in the way. Links, and nothing else (four wait for Charis; Phase 4 adds Distributors and Supermarkets after Where To Buy and Distributor sign in after Become a distributor, all switched on at launch step 9, `docs/phase-4/ARCHITECTURE.md` §2):

| Link | Address |
|---|---|
| Premium Date Fruit Syrup | `https://foodsfromcharis.com/product/syrup` |
| Multi Grain Cereal | `https://foodsfromcharis.com/product/grain` |
| Multi Grain Whole Meal | `https://foodsfromcharis.com/product/meal` |
| Oats Cereal Mix | `https://foodsfromcharis.com/product/oats` |
| Dates Seed Tea | `https://foodsfromcharis.com/product/date` |
| About Us | `https://foodsfromcharis.com/about` |
| Where To Buy | `https://foodsfromcharis.com/where` |
| Become a distributor | `https://distributors.foodsfromcharis.com/register` |
| Contact Us | `https://foodsfromcharis.com/contact` |
| Distributors (Phase 4, behind the launch switch) | `https://foodsfromcharis.com/distributors` |
| Supermarkets (Phase 4, behind the launch switch) | `https://foodsfromcharis.com/supermarkets` |
| Distributor sign in (Phase 4, behind the launch switch) | `/sign-in` |
| Blog (Phase 6, behind the blog switch: website on since 7 December 2026, portal off until launch step 9) | website: `/blog` (an in-app link); portal: `https://foodsfromcharis.com/blog`. The old `http://blog.charisfood.com` link is removed (owner, 6 December 2026, `docs/phase-6/PRD.md` FR-63) |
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
- Use them for product tiles and order summaries. For dense admin lists, use tables instead (PRD 14.2).

### Form fields (from the contact form)
- The fields sit on a yellow `#FFD336` panel with radius 40px.
- Each field has a `rgba(255,255,255,0.3)` background with `backdrop-filter: blur(24px)`, radius 15px, 20px padding and no border. Text is 500 18px.
- Submit button: `#C99F0A`, radius 15px, 20px padding, black text 500 18px.
- The bullets above describe the website. Weight 500 and Inter are not used in either app.
- **Portal changes (PRD 14.2 / DES-07 / DES-08):**
  - On **white** pages (most portal forms), use a white field with `1px solid #696666` (`--text-body`, 5.69:1), radius 15px, padding 12–16px, Nunito 16px, minimum height 48px (44px in admin).
  - Add a **visible label above every field**. The site only uses placeholders.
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
| Confirmation | Two steps, in place, not a dialog. Pressing the action (for example "Cancel order") checks the fields, then shows a `--charis-cream` panel, radius 15px, where the button was: the names, the figures and what the distributor will be emailed. It is used for the actions ARCHITECTURE 4.2 lists (Phase 3's actions added with the owner's approval of 5 December 2026; Phase 5's void an entry, void a loan, remove a receipt, lock a month (and Lock again), reopen a month, and record another salary for someone already paid, under the owner's build mandate of 6 December 2026, `docs/phase-5/DESIGN.md` §1), and no others; Phase 3 forms that collect several fields first (mark delivered, record payment, record return, record payout, change order) open as a panel on the page and their final button shows this confirmation; recording an exact payment is guarded by the empty fields and the bank tick instead. The entries above are locked meanwhile. It has two buttons: one that names the action ("Yes, cancel order"; destructive style if it is one) and "Go back". Focus moves to the panel, "Go back" or Escape returns it to the action, and nothing is sent before the second press. For Remove access the panel shows the person's name and email and holds the reason field, as ARCHITECTURE 5.4 says |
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

  --page-padding-x: 10%;
}

body {
  font-family: var(--font-main);
  color: var(--text-strong);
  background: var(--surface);
  -webkit-font-smoothing: antialiased;
}

button, input, select, textarea { font: inherit; }

@media (max-width: 649px) {
  :root { --page-padding-x: 20px; }
}
```

The admin sets `--page-padding-x: 6%` in its own stylesheet, inside `@media (min-width: 650px)`, so phones keep 20px.

## 8. Staff admin and focus

### Staff admin (DES-09, `docs/mockups/admin/`)
- **Yellow strip:** `--charis-yellow`, 14px 700 `--text-strong`, "CHARIS STAFF AREA: distributors can't see this", then who is signed in and Sign out. The menu also has Sign out on phones.
- **Brown bar:** `--charis-brown`, padding `14px 6%`, the logo (48px) on a white 15px tile, a yellow "Staff admin" badge, and white 600 links with a yellow underline: Queues, Applications, Distributors, Orders, Notifications, Settings.
- **Page:** `--surface-alt`, with white panels: 1px `--border`, radius 40px, 24px padding, no shadow.
- **Queue tiles:** white, radius 20px, label 14px 700, count 32px 900, age 13px 700. The chosen queue has a 2px brown border and cream background. Over 24 hours the age is `--error` and says "over 24 hours". Overdue counts from the delivery date. Upcoming and completed have no age (ARCHITECTURE 4.2).
- **Alerts** (unsent emails, bank account not ready) use the error panel with a button to the screen that fixes it.
- Internal and customer text are separate labelled fields, and the label says who sees it.
- At 649px and below the bar links move to a menu, as in the portal.
- **Navigation:** the main links are in the brown bar (ARCHITECTURE 4.2). The side nav in ARCHITECTURE 3 is the list of sections beside the Settings panels (`AdminSettings.dc.html`): 44px links, the chosen one cream with brown text; on phones it sits above the panel.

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
| 23 | Phase 3: the two-step confirmation extended to the supermarket and payout money actions (`docs/phase-3/DESIGN.md` §1) | new | Approved by the owner, 5 December 2026 |
| 24 | Phase 5 Business records: the two-step confirmation for void an entry or loan, remove a receipt, lock (and Lock again) and reopen a month, and "Yes, record another" / "No, untick" for a second salary; the row highlight in `--charis-cream`; the "Always on" label on system categories; the Counted column on lists opened from a report figure; profit and loss shown as words with `--success` and `--error` text | `docs/phase-5/DESIGN.md` §1 | Approved under the owner's build mandate, 6 December 2026 |
| 25 | Phase 6 Blog: topic buttons and tag pills, the reading column and the quote's yellow bar, share links with yellow icon circles, the author box, grey loading shapes, the admin Live, Draft and Taken down badges, the History Before and After boxes, the Distributors and supermarkets reminder panel | `docs/phase-6/DESIGN.md` §5 | Pending |

### Before launch, as part of the Design gate (ARCHITECTURE 11.1)

Charis's review of the screens (DES-10) is not finished until these are recorded, by a named person:

- **Links:** Charis confirms the three social addresses, one by one. Only a confirmed address is added. (The blog address is settled by Phase 6: `/blog`, behind its switch.)
- **Copyright:** Charis confirms "© 2026 Charis Foods. All rights reserved."
- **Section 9:** no row is Pending.
- **Comparison with the website (DES-05):** registration, catalogue, checkout, payment instructions, order history and admin payment review, running locally with test data, are compared with the live website at the same desktop and 375px sizes.
- **Contrast and look (DES-07, DES-08):** the pairs in section 2, every badge, panel and timeline row, and that nothing about an unconfirmed receipt is green, are checked on the built screens against this file. Where a mockup differs on colour, size or state, this file is right.

This list adds to the architecture's checks and replaces none. These are still needed and are recorded where ARCHITECTURE says: every gate in 11.1, with the wording gate; its step 9 for the public website's links; the real iPhone upload (4.5); the PDF sample (4.6); and the 375px, keyboard and focus checks (12).
